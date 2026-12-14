import { homedir } from "node:os";
import { join } from "node:path";

export const defaultDir = () => process.env.AGENT_HR_DIR || join(homedir(), ".agent-hr");
