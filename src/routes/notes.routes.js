import { Router } from "express";
import {createNote,getProjectNotes,getNoteDetails,updateNote,deleteNote} from "../controllers/notes.controller.js";
import { verifyJWT } from "../middleware/auth.middleware.js";
import { validateProjectPermission } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validator.middleware.js";
import { registerObjectIdParams } from "../middleware/objectid.middleware.js";
import { noteValidator } from "../validators/index.js";
import { AvailableUserRole, userRolesEnum } from "../utils/constants.js";

const router = Router();
registerObjectIdParams(router);

const MANAGERS = [userRolesEnum.ADMIN, userRolesEnum.PROJECT_ADMIN];

router.post("/:projectId",verifyJWT,validateProjectPermission(MANAGERS),noteValidator(),validate,createNote);

router.get("/:projectId",verifyJWT,validateProjectPermission(AvailableUserRole),getProjectNotes);

router.get("/:projectId/:noteId", verifyJWT,validateProjectPermission(AvailableUserRole),getNoteDetails);

router.put("/:projectId/:noteId",verifyJWT,validateProjectPermission(MANAGERS),noteValidator(),validate,updateNote);

router.delete("/:projectId/:noteId",verifyJWT,validateProjectPermission(MANAGERS),deleteNote);

export default router;
