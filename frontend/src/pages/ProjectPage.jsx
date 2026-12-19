import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, CheckCircle2, Circle, FileText, ListTodo, Pencil, Plus, Sparkles, Trash2, Users, X } from 'lucide-react'
import api, { getErrorMessage } from '../lib/api'
import { useAuth } from '../context/useAuth'

const statuses = ['todo', 'in_progress', 'done']
const priorities = ['low', 'medium', 'high']

function displayName(person) {
  return person?.fullname || person?.username || 'Unknown user'
}

function TaskPriority({ value }) {
  return <span className={`priority-pill priority-${value || 'medium'}`}>{value || 'medium'}</span>
}

function TaskStatus({ value }) {
  return <span className={`status-pill status-pill-${value || 'todo'}`}>{(value || 'todo').replace('_', ' ')}</span>
}

export default function ProjectPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [project, setProject] = useState(null)
  const [role, setRole] = useState('')
  const [tasks, setTasks] = useState([])
  const [notes, setNotes] = useState([])
  const [members, setMembers] = useState([])
  const [activeTab, setActiveTab] = useState('tasks')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [showNoteForm, setShowNoteForm] = useState(false)
  const [showMemberForm, setShowMemberForm] = useState(false)
  const [showProjectForm, setShowProjectForm] = useState(false)
  const [editingNote, setEditingNote] = useState(null)
  const [taskForm, setTaskForm] = useState({ title: '', description: '', assignedTo: '', priority: 'medium' })
  const [editingTask, setEditingTask] = useState(null)
  const [projectForm, setProjectForm] = useState({ name: '', description: '' })
  const [noteContent, setNoteContent] = useState('')
  const [memberForm, setMemberForm] = useState({ email: '', role: 'member' })
  const [saving, setSaving] = useState(false)
  const [expandedTaskId, setExpandedTaskId] = useState('')
  const [subtasksByTask, setSubtasksByTask] = useState({})
  const [subtaskTitle, setSubtaskTitle] = useState('')
  const [subtaskLoadingTaskId, setSubtaskLoadingTaskId] = useState('')
  const [subtaskSaving, setSubtaskSaving] = useState(false)
  const [generatingTaskId, setGeneratingTaskId] = useState('')
  const [updatingSubtaskId, setUpdatingSubtaskId] = useState('')

  const loadProject = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [projectResponse, taskResponse, noteResponse, memberResponse, projectsResponse] = await Promise.all([
        api.get(`/projects/${projectId}`),
        api.get(`/tasks/${projectId}`),
        api.get(`/notes/${projectId}`),
        api.get(`/projects/${projectId}/members`),
        api.get('/projects'),
      ])
      setProject(projectResponse.data.data)
      setTasks(taskResponse.data.data || [])
      setNotes(noteResponse.data.data || [])
      setMembers(memberResponse.data.data || [])
      setRole(projectsResponse.data.data.find((item) => item.project._id === projectId)?.role || '')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => { loadProject() }, [loadProject])

  const isAdmin = role === 'admin'                                   // project settings, team, delete project
  const canManage = role === 'admin' || role === 'project_admin'     // tasks, subtasks, notes
  const canChangeStatus = (task) => canManage || (task.assignedTo?._id || task.assignedTo) === user?._id
  const completed = tasks.filter((task) => task.status === 'done').length
  const progress = tasks.length ? Math.round((completed / tasks.length) * 100) : 0

  function showSuccess(message) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  async function createTask(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = { title: taskForm.title, description: taskForm.description, priority: taskForm.priority }
      if (taskForm.assignedTo) payload.assignedTo = taskForm.assignedTo
      const response = await api.post(`/tasks/${projectId}`, payload)
      setTasks((current) => [response.data.data, ...current])
      setTaskForm({ title: '', description: '', assignedTo: '', priority: 'medium' })
      setShowTaskForm(false)
      showSuccess('Task added to the project.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function updateTaskStatus(task, status) {
    if (task.status === status || !canChangeStatus(task)) return
    try {
      const response = await api.put(`/tasks/${projectId}/${task._id}`, { status })
      setTasks((current) => current.map((item) => item._id === task._id ? response.data.data : item))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  function startEditTask(task) {
    setEditingTask({
      _id: task._id,
      title: task.title,
      description: task.description || '',
      priority: task.priority || 'medium',
      status: task.status || 'todo',
      assignedTo: task.assignedTo?._id || task.assignedTo || '',
    })
  }

  async function saveTask(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const { _id, ...payload } = editingTask
      const response = await api.put(`/tasks/${projectId}/${_id}`, payload)
      setTasks((current) => current.map((item) => item._id === _id ? response.data.data : item))
      setEditingTask(null)
      showSuccess('Task updated.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function deleteTask(taskId) {
    if (!window.confirm('Delete this task? This cannot be undone.')) return
    try {
      await api.delete(`/tasks/${projectId}/${taskId}`)
      setTasks((current) => current.filter((task) => task._id !== taskId))
      showSuccess('Task deleted.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  async function toggleSubtasks(task) {
    if (expandedTaskId === task._id) {
      setExpandedTaskId('')
      setSubtaskTitle('')
      return
    }

    setExpandedTaskId(task._id)
    setSubtaskTitle('')
    if (Object.prototype.hasOwnProperty.call(subtasksByTask, task._id)) return

    setSubtaskLoadingTaskId(task._id)
    setError('')
    try {
      const response = await api.get(`/tasks/${projectId}/${task._id}/subtasks`)
      setSubtasksByTask((current) => ({ ...current, [task._id]: response.data.data || [] }))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubtaskLoadingTaskId('')
    }
  }

  async function createSubtask(event, task) {
    event.preventDefault()
    setSubtaskSaving(true)
    setError('')
    try {
      const response = await api.post(`/tasks/${projectId}/${task._id}/subtasks`, { title: subtaskTitle })
      setSubtasksByTask((current) => ({
        ...current,
        [task._id]: [...(current[task._id] || []), response.data.data],
      }))
      setSubtaskTitle('')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubtaskSaving(false)
    }
  }

  async function generateSubtasks(task) {
    setGeneratingTaskId(task._id)
    setError('')
    try {
      const response = await api.post(`/tasks/${projectId}/${task._id}/ai-subtasks`)
      setSubtasksByTask((current) => ({
        ...current,
        [task._id]: [...(current[task._id] || []), ...(response.data.data || [])],
      }))
      showSuccess('AI subtasks generated.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setGeneratingTaskId('')
    }
  }

  async function updateSubtask(taskId, subtask, updates) {
    setUpdatingSubtaskId(subtask._id)
    setError('')
    try {
      const response = await api.put(`/tasks/${projectId}/${taskId}/${subtask._id}`, updates)
      setSubtasksByTask((current) => ({
        ...current,
        [taskId]: current[taskId].map((item) => item._id === subtask._id ? response.data.data : item),
      }))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setUpdatingSubtaskId('')
    }
  }

  async function deleteSubtask(taskId, subtaskId) {
    setError('')
    try {
      await api.delete(`/tasks/${projectId}/${taskId}/${subtaskId}`)
      setSubtasksByTask((current) => ({
        ...current,
        [taskId]: current[taskId].filter((item) => item._id !== subtaskId),
      }))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  async function saveProject(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const response = await api.put(`/projects/${projectId}`, projectForm)
      setProject(response.data.data)
      setShowProjectForm(false)
      showSuccess('Project details updated.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function deleteProject() {
    if (!window.confirm('Delete this project? Its tasks, subtasks and notes will be deleted too. This cannot be undone.')) return
    try {
      await api.delete(`/projects/${projectId}`)
      navigate('/')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  async function createNote(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const response = await api.post(`/notes/${projectId}`, { content: noteContent })
      setNotes((current) => [response.data.data, ...current])
      setNoteContent('')
      setShowNoteForm(false)
      showSuccess('Note added.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function saveNote(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const response = await api.put(`/notes/${projectId}/${editingNote._id}`, { content: editingNote.content })
      setNotes((current) => current.map((note) => note._id === editingNote._id ? response.data.data : note))
      setEditingNote(null)
      showSuccess('Note updated.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function deleteNote(noteId) {
    if (!window.confirm('Delete this note? This cannot be undone.')) return
    try {
      await api.delete(`/notes/${projectId}/${noteId}`)
      setNotes((current) => current.filter((note) => note._id !== noteId))
      showSuccess('Note deleted.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  async function addMember(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.post(`/projects/${projectId}/members`, memberForm)
      setShowMemberForm(false)
      setMemberForm({ email: '', role: 'member' })
      await loadProject()
      showSuccess('Team member added.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function updateMemberRole(member, newrole) {
    try {
      await api.put(`/projects/${projectId}/members/${member.user?._id || member.user}`, { newrole })
      setMembers((current) => current.map((item) => item._id === member._id ? { ...item, role: newrole } : item))
      showSuccess('Member role updated.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  async function removeMember(member) {
    if (!window.confirm('Remove this member from the project?')) return
    try {
      await api.delete(`/projects/${projectId}/members/${member.user?._id || member.user}`)
      setMembers((current) => current.filter((item) => item._id !== member._id))
      showSuccess('Member removed.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  const memberOptions = useMemo(() => members.map((member) => ({
    id: member.user?._id || member.user,
    name: displayName(member.user),
    role: member.role,
  })).filter((member) => member.id), [members])

  if (loading) return <div className="loading-panel project-loading"><span className="spinner" /> Loading project...</div>

  return (
    <>
      <div className="project-back"><Link to="/"><ArrowLeft size={16} /> All projects</Link></div>
      {error && <div className="alert alert-error dashboard-alert" role="alert">{error}</div>}
      {notice && <div className="toast"><CheckCircle2 size={18} />{notice}</div>}
      {!project ? <div className="empty-state"><h3>Project could not be loaded</h3><p>Check that you have access and try again.</p><button className="button button-secondary" onClick={loadProject}>Try again</button></div> : <>
        <section className="project-hero">
          <div className="project-hero-main">
            <span className="eyebrow">PROJECT WORKSPACE</span>
            <h1>{project.name}</h1>
            <p>{project.description || 'No project description has been added.'}</p>
            <div className="project-hero-meta"><span className="role-pill role-admin">{role || 'member'}</span><span><Users size={15} /> {members.length} {members.length === 1 ? 'member' : 'members'}</span></div>
          </div>
          <div className="project-progress-card"><div className="progress-label"><span>Overall progress</span><strong>{progress}%</strong></div><div className="progress-track progress-large"><span style={{ width: `${progress}%` }} /></div><small>{completed} of {tasks.length} tasks completed</small></div>
        </section>
        {isAdmin && <div className="project-header-actions">
            <button className="button button-secondary button-compact" onClick={() => { setProjectForm({ name: project.name, description: project.description || '' }); setShowProjectForm(true) }}>Edit project</button>
            {project.createdBy?.toString() === user?._id?.toString() && <button className="button button-danger button-compact" onClick={deleteProject}><Trash2 size={14} /> Delete project</button>}
        </div>}
        {showProjectForm && <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setShowProjectForm(false)}>
            <div className="modal">
              <div className="modal-heading"><div><span className="eyebrow">PROJECT SETTINGS</span><h2>Edit project</h2></div><button className="icon-button" onClick={() => setShowProjectForm(false)} aria-label="Close"><X size={19} /></button></div>
              <form onSubmit={saveProject} className="stack-form">
                <label>Project name<input autoFocus required value={projectForm.name} onChange={(event) => setProjectForm({ ...projectForm, name: event.target.value })} /></label>
                <label>Description<textarea rows="3" value={projectForm.description} onChange={(event) => setProjectForm({ ...projectForm, description: event.target.value })} placeholder="What are you working on?" /></label>
                <div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setShowProjectForm(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Saving...' : 'Save changes'} <Check size={15} /></button></div>
              </form>
            </div>
        </div>}

        {editingTask && <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setEditingTask(null)}>
            <div className="modal">
              <div className="modal-heading"><div><span className="eyebrow">TASK</span><h2>Edit task</h2></div><button className="icon-button" onClick={() => setEditingTask(null)} aria-label="Close"><X size={19} /></button></div>
              <form onSubmit={saveTask} className="stack-form">
                <label>Title<input autoFocus required value={editingTask.title} onChange={(event) => setEditingTask({ ...editingTask, title: event.target.value })} /></label>
                <label>Description<textarea rows="3" value={editingTask.description} onChange={(event) => setEditingTask({ ...editingTask, description: event.target.value })} /></label>
                <label>Status<select value={editingTask.status} onChange={(event) => setEditingTask({ ...editingTask, status: event.target.value })}>{statuses.map((st) => <option key={st} value={st}>{st.replace('_', ' ')}</option>)}</select></label>
                <label>Priority<select value={editingTask.priority} onChange={(event) => setEditingTask({ ...editingTask, priority: event.target.value })}>{priorities.map((p) => <option key={p} value={p}>{p}</option>)}</select></label>
                <label>Assigned to<select value={editingTask.assignedTo} onChange={(event) => setEditingTask({ ...editingTask, assignedTo: event.target.value })}><option value="">Unassigned</option>{memberOptions.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
                {error && <div className="alert alert-error">{error}</div>}
                <div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setEditingTask(null)}>Cancel</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Saving...' : 'Save task'} <Check size={15} /></button></div>
              </form>
            </div>
        </div>}

        <div className="project-tabs">
          <button className={activeTab === 'tasks' ? 'tab-active' : ''} onClick={() => setActiveTab('tasks')}><CheckCircle2 size={17} /> Tasks <span>{tasks.length}</span></button>
          <button className={activeTab === 'notes' ? 'tab-active' : ''} onClick={() => setActiveTab('notes')}><FileText size={17} /> Notes <span>{notes.length}</span></button>
          <button className={activeTab === 'team' ? 'tab-active' : ''} onClick={() => setActiveTab('team')}><Users size={17} /> Team <span>{members.length}</span></button>
        </div>

        {activeTab === 'tasks' && <section className="section-block project-section">
          <div className="section-heading"><div><h2>Project tasks</h2><p>Manage the next steps for this project.</p></div>{canManage && <button className="button button-primary" onClick={() => { setShowTaskForm(!showTaskForm); setError('') }}><Plus size={17} /> Add task</button>}</div>
          {showTaskForm && <form className="inline-form task-create-form" onSubmit={createTask}>
            <div className="inline-form-title"><strong>New task</strong><button type="button" className="icon-button" onClick={() => setShowTaskForm(false)} aria-label="Close"><X size={18} /></button></div>
            <label>Task title<input autoFocus required value={taskForm.title} onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })} placeholder="What needs to be done?" /></label>
            <label>Description <span className="optional-label">Optional</span><textarea rows="2" value={taskForm.description} onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })} placeholder="Add a few details" /></label>
            <label>Priority<select value={taskForm.priority} onChange={(event) => setTaskForm({ ...taskForm, priority: event.target.value })}>{priorities.map((p) => <option key={p} value={p}>{p}</option>)}</select></label>
            {memberOptions.length > 0 && <label>Assign to <span className="optional-label">Optional</span><select value={taskForm.assignedTo} onChange={(event) => setTaskForm({ ...taskForm, assignedTo: event.target.value })}><option value="">Unassigned</option>{memberOptions.map((member) => <option key={member.id} value={member.id}>{member.id === user?._id ? `${member.name} (you)` : member.name} · {member.role}</option>)}</select></label>}
            <div className="inline-form-footer"><button className="button button-primary button-compact" disabled={saving}>{saving ? 'Adding...' : 'Add task'} <Plus size={15} /></button></div>
          </form>}
          {tasks.length ? <div className="project-task-list">{tasks.map((task) => <div className={`project-task-item${expandedTaskId === task._id ? ' task-item-expanded' : ''}`} key={task._id}>
            <article className="project-task-row">
              <span className={`task-status-mark status-${task.status || 'todo'}`}>{task.status === 'done' ? <CheckCircle2 size={18} /> : <Circle size={17} />}</span>
              <div className="project-task-copy"><strong>{task.title}</strong><p>{task.description || 'No description'}</p><small>{task.assignedTo?.username ? `Assigned to ${displayName(task.assignedTo)}` : task.assignedTo?._id || task.assignedTo ? `Assigned · ${(task.assignedTo?._id || task.assignedTo).toString().slice(-6)}` : 'Unassigned'}</small></div>
              <div className="project-task-actions"><TaskPriority value={task.priority} /><TaskStatus value={task.status} />{canChangeStatus(task) && <select aria-label={`Update status for ${task.title}`} value={task.status || 'todo'} onChange={(event) => updateTaskStatus(task, event.target.value)}>{statuses.map((status) => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}</select>}<button className="button button-secondary button-compact subtask-toggle" onClick={() => toggleSubtasks(task)} aria-expanded={expandedTaskId === task._id}><ListTodo size={15} /> Subtasks</button>{canManage && <button className="icon-button" onClick={() => startEditTask(task)} title="Edit task"><Pencil size={15} /></button>}{canManage && <button className="icon-button danger-hover" onClick={() => deleteTask(task._id)} title="Delete task"><Trash2 size={16} /></button>}</div>
            </article>
            {expandedTaskId === task._id && <div className="subtask-panel">
              <div className="subtask-panel-heading"><strong>Subtasks</strong>{canManage && <button className="button button-secondary button-compact" onClick={() => generateSubtasks(task)} disabled={generatingTaskId === task._id}><Sparkles size={15} />{generatingTaskId === task._id ? 'Generating...' : 'Generate with AI'}</button>}</div>
              {subtaskLoadingTaskId === task._id ? <div className="subtask-loading"><span className="spinner" /> Loading subtasks...</div> : <>
                {(subtasksByTask[task._id] || []).length ? <ul className="subtask-list">{subtasksByTask[task._id].map((subtask) => <li key={subtask._id}>
                  <label><input type="checkbox" checked={subtask.isCompleted} disabled={updatingSubtaskId === subtask._id} onChange={(event) => updateSubtask(task._id, subtask, { isCompleted: event.target.checked })} /><span className={subtask.isCompleted ? 'subtask-completed' : ''}>{subtask.title}</span></label>
                  {canManage && <button className="icon-button danger-hover" onClick={() => deleteSubtask(task._id, subtask._id)} title="Delete subtask"><Trash2 size={14} /></button>}
                </li>)}</ul> : <p className="muted-copy subtask-empty">No subtasks yet. Add one or generate suggestions with AI.</p>}
                {canManage && <form className="subtask-create-form" onSubmit={(event) => createSubtask(event, task)}><input required value={subtaskTitle} onChange={(event) => setSubtaskTitle(event.target.value)} placeholder="Add a subtask" aria-label="New subtask title" /><button className="button button-primary button-compact" disabled={subtaskSaving || !subtaskTitle.trim()}>{subtaskSaving ? 'Adding...' : 'Add'} <Plus size={14} /></button></form>}
              </>}
            </div>}
          </div>)}</div> : <div className="empty-state compact-empty"><div className="empty-icon"><CheckCircle2 size={22} /></div><h3>No tasks yet</h3><p>Tasks help the team turn this project into progress.</p>{canManage && <button className="button button-primary" onClick={() => setShowTaskForm(true)}><Plus size={16} /> Add your first task</button>}</div>}
        </section>}

        {activeTab === 'notes' && <section className="section-block project-section">
          <div className="section-heading"><div><h2>Project notes</h2><p>Keep important decisions and details together.</p></div>{canManage && <button className="button button-primary" onClick={() => { setShowNoteForm(!showNoteForm); setError('') }}><Plus size={17} /> Add note</button>}</div>
          {showNoteForm && <form className="inline-form" onSubmit={createNote}><div className="inline-form-title"><strong>New note</strong><button type="button" className="icon-button" onClick={() => setShowNoteForm(false)} aria-label="Close"><X size={18} /></button></div><label>Note content<textarea rows="5" required value={noteContent} onChange={(event) => setNoteContent(event.target.value)} placeholder="Write an update, decision, or useful detail..." /></label><div className="inline-form-footer"><button className="button button-primary button-compact" disabled={saving}>{saving ? 'Saving...' : 'Save note'} <Check size={15} /></button></div></form>}
          {notes.length ? <div className="notes-grid">{notes.map((note) => <article className="note-card" key={note._id}>
            {editingNote?._id === note._id ? <form onSubmit={saveNote} className="note-edit-form"><label>Edit note<textarea rows="5" required value={editingNote.content} onChange={(event) => setEditingNote({ ...editingNote, content: event.target.value })} /></label><div className="note-edit-actions"><button type="button" className="button button-secondary button-compact" onClick={() => setEditingNote(null)}>Cancel</button><button className="button button-primary button-compact" disabled={saving}>{saving ? 'Saving...' : 'Save'} <Check size={14} /></button></div></form> : <>
              <div className="note-card-top"><span><FileText size={17} /> Project note</span>{canManage && <div className="note-actions"><button className="icon-button" onClick={() => setEditingNote({ _id: note._id, content: note.content })} title="Edit note"><FileText size={15} /></button><button className="icon-button danger-hover" onClick={() => deleteNote(note._id)} title="Delete note"><Trash2 size={16} /></button></div>}</div><p>{note.content}</p><small>{note.createdBy?.username ? `Added by ${note.createdBy.username}` : 'Project team'} · {new Date(note.createdAt).toLocaleDateString()}</small>
            </>}</article>)}</div> : <div className="empty-state compact-empty"><div className="empty-icon"><FileText size={22} /></div><h3>No notes yet</h3><p>Capture project context so everyone stays on the same page.</p>{canManage && <button className="button button-primary" onClick={() => setShowNoteForm(true)}><Plus size={16} /> Add a note</button>}</div>}
        </section>}

        {activeTab === 'team' && <section className="section-block project-section">
          <div className="section-heading"><div><h2>Project team</h2><p>People collaborating in this workspace.</p></div>{isAdmin && <button className="button button-primary" onClick={() => { setShowMemberForm(!showMemberForm); setError('') }}><Plus size={17} /> Add member</button>}</div>
          {showMemberForm && <form className="inline-form member-form" onSubmit={addMember}><div className="inline-form-title"><strong>Invite a teammate</strong><button type="button" className="icon-button" onClick={() => setShowMemberForm(false)} aria-label="Close"><X size={18} /></button></div><label>Account email<input type="email" required value={memberForm.email} onChange={(event) => setMemberForm({ ...memberForm, email: event.target.value })} placeholder="teammate@company.com" /></label><label>Project role<select value={memberForm.role} onChange={(event) => setMemberForm({ ...memberForm, role: event.target.value })}><option value="member">Member</option><option value="project_admin">Project admin</option><option value="admin">Admin</option></select></label><div className="inline-form-footer"><button className="button button-primary button-compact" disabled={saving}>{saving ? 'Adding...' : 'Add member'} <Plus size={15} /></button></div></form>}
          <div className="member-list">{members.map((member) => {
            const memberId = member.user?._id || member.user
            const isSelf = memberId?.toString() === user?._id?.toString()
            return <article className="member-row" key={member._id}><div className="avatar">{displayName(member.user).slice(0, 2).toUpperCase()}</div><div className="member-copy"><strong>{displayName(member.user)}{isSelf && <span className="you-label">You</span>}</strong><small>{member.user?.email || ''}</small></div>{isAdmin ? <select aria-label="Member role" value={member.role} onChange={(event) => updateMemberRole(member, event.target.value)}><option value="member">Member</option><option value="project_admin">Project admin</option><option value="admin">Admin</option></select> : <span className="role-pill">{member.role}</span>}{isAdmin && !isSelf && <button className="icon-button danger-hover" onClick={() => removeMember(member)} title="Remove member"><Trash2 size={16} /></button>}</article>
          })}</div>
          {!members.length && <div className="empty-state compact-empty"><h3>No members found</h3><p>Team membership will appear here.</p></div>}
        </section>}
      </>}
    </>
  )
}
