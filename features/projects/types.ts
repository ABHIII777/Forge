import type { ProjectStatus } from "@/types";

export interface ProjectListItem {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  key: string;
  status: ProjectStatus;
  progress: number;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceOption {
  id: string;
  name: string;
  slug: string;
}

export type ProjectSort = "newest" | "oldest" | "name" | "progress";

export type StatusFilter = ProjectStatus | "all";

export interface ProjectFormValues {
  name: string;
  key: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  workspaceId: string;
}

export interface CreateProjectInput {
  name: string;
  key: string;
  description: string;
  status: ProjectStatus;
  workspaceId: string;
}

export interface UpdateProjectInput {
  id: string;
  changes: {
    name: string;
    key: string;
    description: string;
    status: ProjectStatus;
    progress: number;
  };
}

export interface LiveStatusEvent {
  projectId: string;
  status: ProjectStatus;
  progress: number;
  updatedAt: string;
  source: "websocket" | "simulated";
}

export interface ProjectLiveEvent extends LiveStatusEvent {
  projectName: string;
}
