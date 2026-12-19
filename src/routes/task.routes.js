import { Router } from "express";

import {createTask,getProjectTasks,getTaskDetails,updateTask,deleteTask,createSubtasks,getSubtasks,updateSubTask,deleteSubTask,generateAISubtasksController} from "../controllers/task.controller.js"
import { verifyJWT } from "../middleware/auth.middleware.js";
import { validateProjectPermission } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validator.middleware.js";
import { registerObjectIdParams } from "../middleware/objectid.middleware.js";
import { createTaskValidator,updateTaskValidator,createSubtaskValidator,updateSubtaskValidator } from "../validators/index.js";
import { AvailableUserRole, userRolesEnum } from "../utils/constants.js";

const router = Router();
registerObjectIdParams(router);

//roles that can manage (create/edit/delete) tasks, subtasks and notes
const MANAGERS = [userRolesEnum.ADMIN, userRolesEnum.PROJECT_ADMIN];

router.post("/:projectId",verifyJWT,validateProjectPermission(MANAGERS),createTaskValidator(),validate,createTask);

router.get("/:projectId",verifyJWT,validateProjectPermission(AvailableUserRole),getProjectTasks);

router.get("/:projectId/:taskId",verifyJWT,validateProjectPermission(AvailableUserRole),getTaskDetails);

//plain members may only change the status of a task assigned to them (enforced in the controller)
router.put("/:projectId/:taskId",verifyJWT,validateProjectPermission(AvailableUserRole),updateTaskValidator(),validate,updateTask);

router.delete("/:projectId/:taskId",verifyJWT,validateProjectPermission(MANAGERS),deleteTask);

router.post("/:projectId/:taskId/subtasks",verifyJWT,validateProjectPermission(MANAGERS),createSubtaskValidator(),validate,createSubtasks);

router.get("/:projectId/:taskId/subtasks",verifyJWT,validateProjectPermission(AvailableUserRole),getSubtasks);

router.put("/:projectId/:taskId/:subTaskId",verifyJWT,validateProjectPermission(AvailableUserRole),updateSubtaskValidator(),validate,updateSubTask);

router.delete("/:projectId/:taskId/:subTaskId",verifyJWT,validateProjectPermission(MANAGERS),deleteSubTask);

router.post("/:projectId/:taskId/ai-subtasks",verifyJWT,validateProjectPermission(MANAGERS),generateAISubtasksController);

export default router;
