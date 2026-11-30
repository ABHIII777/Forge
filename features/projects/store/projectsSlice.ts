import {
  createAsyncThunk,
  createSelector,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import type { ProjectStatus } from "@/types";
import type {
  CreateProjectInput,
  LiveStatusEvent,
  ProjectListItem,
  ProjectLiveEvent,
  ProjectSort,
  StatusFilter,
  UpdateProjectInput,
  WorkspaceOption,
} from "../types";
import { isProjectStatus } from "../lib/projectStatus";

type RequestStatus = "idle" | "loading" | "succeeded" | "failed";
type LiveStatus = "connecting" | "connected" | "disconnected";

export interface ProjectsState {
  items: ProjectListItem[];
  workspaces: WorkspaceOption[];
  requestStatus: RequestStatus;
  error: string | null;
  search: string;
  statusFilter: StatusFilter;
  sortBy: ProjectSort;
  liveStatus: LiveStatus;
  lastLiveEvent: ProjectLiveEvent | null;
}

const initialState: ProjectsState = {
  items: [],
  workspaces: [],
  requestStatus: "idle",
  error: null,
  search: "",
  statusFilter: "all",
  sortBy: "newest",
  liveStatus: "connecting",
  lastLiveEvent: null,
};

function toIso(value: unknown): string {
  const date =
    typeof value === "string" || value instanceof Date
      ? new Date(value)
      : new Date();

  return Number.isNaN(date.getTime())
    ? new Date().toISOString()
    : date.toISOString();
}

function normalizeProject(row: Record<string, unknown>): ProjectListItem {
  const progress =
    typeof row.progress === "number"
      ? Math.min(100, Math.max(0, Math.round(row.progress)))
      : 0;

  return {
    id: typeof row.id === "string" ? row.id : "",
    workspaceId:
      typeof row.workspaceId === "string" ? row.workspaceId : "",
    name: typeof row.name === "string" ? row.name : "Untitled project",
    description:
      typeof row.description === "string" ? row.description : null,
    key: typeof row.key === "string" ? row.key : "",
    status: isProjectStatus(row.status) ? row.status : "planning",
    progress,
    ownerId: typeof row.ownerId === "string" ? row.ownerId : "",
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt ?? row.createdAt),
  };
}

function normalizeWorkspace(row: Record<string, unknown>): WorkspaceOption | null {
  if (typeof row.id !== "string" || typeof row.name !== "string") return null;

  return {
    id: row.id,
    name: row.name,
    slug: typeof row.slug === "string" ? row.slug : "",
  };
}

function records(body: unknown, key: string): Record<string, unknown>[] {
  if (!body || typeof body !== "object") return [];

  const value = (body as Record<string, unknown>)[key];
  if (!Array.isArray(value)) return [];

  return value.filter(
    (item): item is Record<string, unknown> =>
      Boolean(item) && typeof item === "object",
  );
}

async function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}

function readError(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;

  const record = body as Record<string, unknown>;

  if (typeof record.error === "string") return record.error;
  if (typeof record.message === "string") return record.message;

  if (record.error && typeof record.error === "object") {
    const details = record.error as {
      fieldErrors?: Record<string, string[]>;
      formErrors?: string[];
    };

    const fieldError = Object.values(details.fieldErrors ?? {})
      .flat()
      .find(Boolean);

    if (fieldError) return fieldError;
    if (details.formErrors?.[0]) return details.formErrors[0];
  }

  return fallback;
}

function messageFromError(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export const fetchProjects = createAsyncThunk<
  { projects: ProjectListItem[]; workspaces: WorkspaceOption[] },
  void,
  { rejectValue: string }
>("projects/fetchProjects", async (_, { rejectWithValue }) => {
  try {
    const [projectsResponse, workspacesResponse] = await Promise.all([
      fetch("/api/projects", { cache: "no-store" }),
      fetch("/api/workspaces", { cache: "no-store" }),
    ]);

    const projectsBody = await readJson(projectsResponse);

    if (!projectsResponse.ok) {
      return rejectWithValue(
        readError(projectsBody, "Failed to load projects"),
      );
    }

    const workspacesBody = workspacesResponse.ok
      ? await readJson(workspacesResponse)
      : null;

    return {
      projects: records(projectsBody, "projects").map(normalizeProject),
      workspaces: records(workspacesBody, "workspaces")
        .map(normalizeWorkspace)
        .filter((workspace): workspace is WorkspaceOption => Boolean(workspace)),
    };
  } catch (error) {
    return rejectWithValue(
      messageFromError(error, "Failed to load projects"),
    );
  }
});

export const createProject = createAsyncThunk<
  ProjectListItem,
  CreateProjectInput,
  { rejectValue: string }
>("projects/createProject", async (input, { rejectWithValue }) => {
  try {
    const response = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...input,
        description: input.description.trim() || undefined,
      }),
    });

    const body = await readJson(response);

    if (!response.ok) {
      return rejectWithValue(
        readError(body, "Failed to create project"),
      );
    }

    const project =
      body && typeof body === "object"
        ? (body as Record<string, unknown>).project
        : null;

    if (!project || typeof project !== "object") {
      return rejectWithValue("The server did not return the new project");
    }

    return normalizeProject(project as Record<string, unknown>);
  } catch (error) {
    return rejectWithValue(
      messageFromError(error, "Failed to create project"),
    );
  }
});

export const updateProject = createAsyncThunk<
  ProjectListItem,
  UpdateProjectInput,
  { rejectValue: string }
>("projects/updateProject", async ({ id, changes }, { rejectWithValue }) => {
  try {
    const response = await fetch(`/api/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...changes,
        description: changes.description.trim() || null,
      }),
    });

    const body = await readJson(response);

    if (!response.ok) {
      return rejectWithValue(
        readError(body, "Failed to update project"),
      );
    }

    const project =
      body && typeof body === "object"
        ? (body as Record<string, unknown>).project
        : null;

    if (!project || typeof project !== "object") {
      return rejectWithValue("The server did not return the updated project");
    }

    return normalizeProject(project as Record<string, unknown>);
  } catch (error) {
    return rejectWithValue(
      messageFromError(error, "Failed to update project"),
    );
  }
});

export const deleteProject = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>("projects/deleteProject", async (id, { rejectWithValue }) => {
  try {
    const response = await fetch(`/api/projects/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      const body = await readJson(response);
      return rejectWithValue(
        readError(body, "Failed to delete project"),
      );
    }

    return id;
  } catch (error) {
    return rejectWithValue(
      messageFromError(error, "Failed to delete project"),
    );
  }
});

const projectsSlice = createSlice({
  name: "projects",
  initialState,
  reducers: {
    setSearch(state, action: PayloadAction<string>) {
      state.search = action.payload;
    },
    setStatusFilter(state, action: PayloadAction<StatusFilter>) {
      state.statusFilter = action.payload;
    },
    setSortBy(state, action: PayloadAction<ProjectSort>) {
      state.sortBy = action.payload;
    },
    clearFilters(state) {
      state.search = "";
      state.statusFilter = "all";
      state.sortBy = "newest";
    },
    liveStatusChanged(state, action: PayloadAction<LiveStatus>) {
      state.liveStatus = action.payload;
    },
    projectStatusReceived(state, action: PayloadAction<LiveStatusEvent>) {
      const index = state.items.findIndex(
        (project) => project.id === action.payload.projectId,
      );

      if (index === -1) return;

      const current = state.items[index];
      if (
        current.status === action.payload.status &&
        current.progress === action.payload.progress
      ) {
        return;
      }

      state.items[index] = {
        ...current,
        status: action.payload.status,
        progress: action.payload.progress,
        updatedAt: action.payload.updatedAt,
      };

      state.lastLiveEvent = {
        ...action.payload,
        projectName: current.name,
      };
    },
    dismissLiveEvent(state) {
      state.lastLiveEvent = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(fetchProjects.pending, (state) => {
        state.requestStatus = "loading";
        state.error = null;
      })
      .addCase(fetchProjects.fulfilled, (state, action) => {
        state.requestStatus = "succeeded";
        state.items = action.payload.projects;
        state.workspaces = action.payload.workspaces;
        state.error = null;
      })
      .addCase(fetchProjects.rejected, (state, action) => {
        state.requestStatus = "failed";
        state.error = action.payload ?? "Failed to load projects";
      })
      .addCase(createProject.fulfilled, (state, action) => {
        const exists = state.items.some(
          (project) => project.id === action.payload.id,
        );
        if (!exists) state.items.unshift(action.payload);
      })
      .addCase(updateProject.fulfilled, (state, action) => {
        state.items = state.items.map((project) =>
          project.id === action.payload.id ? action.payload : project,
        );
      })
      .addCase(deleteProject.fulfilled, (state, action) => {
        state.items = state.items.filter(
          (project) => project.id !== action.payload,
        );
      });
  },
});

export const {
  setSearch,
  setStatusFilter,
  setSortBy,
  clearFilters,
  liveStatusChanged,
  projectStatusReceived,
  dismissLiveEvent,
} = projectsSlice.actions;

type ProjectsRoot = { projects: ProjectsState };

export const selectProjectsState = (state: ProjectsRoot) => state.projects;
export const selectAllProjects = (state: ProjectsRoot) =>
  state.projects.items;
export const selectSearch = (state: ProjectsRoot) => state.projects.search;
export const selectStatusFilter = (state: ProjectsRoot) =>
  state.projects.statusFilter;
export const selectSortBy = (state: ProjectsRoot) => state.projects.sortBy;
export const selectRequestStatus = (state: ProjectsRoot) =>
  state.projects.requestStatus;
export const selectProjectsError = (state: ProjectsRoot) =>
  state.projects.error;
export const selectWorkspaces = (state: ProjectsRoot) =>
  state.projects.workspaces;
export const selectLiveStatus = (state: ProjectsRoot) =>
  state.projects.liveStatus;
export const selectLastLiveEvent = (state: ProjectsRoot) =>
  state.projects.lastLiveEvent;

export const selectFilteredProjects = createSelector(
  [selectAllProjects, selectSearch, selectStatusFilter, selectSortBy],
  (items, search, statusFilter, sortBy) => {
    const query = search.trim().toLowerCase();

    const filtered = items.filter((project) => {
      const matchesStatus =
        statusFilter === "all" || project.status === statusFilter;

      if (!matchesStatus) return false;
      if (!query) return true;

      return (
        project.name.toLowerCase().includes(query) ||
        project.key.toLowerCase().includes(query) ||
        (project.description ?? "").toLowerCase().includes(query)
      );
    });

    return filtered.sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "progress") return b.progress - a.progress;

      const aCreated = new Date(a.createdAt).getTime();
      const bCreated = new Date(b.createdAt).getTime();

      return sortBy === "oldest" ? aCreated - bCreated : bCreated - aCreated;
    });
  },
);

export const selectProjectStats = createSelector(
  [selectAllProjects],
  (items) => {
    const counts: Record<ProjectStatus, number> = {
      planning: 0,
      active: 0,
      on_hold: 0,
      completed: 0,
      archived: 0,
    };

    let progressTotal = 0;

    items.forEach((project) => {
      counts[project.status] += 1;
      progressTotal += project.progress;
    });

    return {
      ...counts,
      total: items.length,
      averageProgress: items.length
        ? Math.round(progressTotal / items.length)
        : 0,
    };
  },
);

export default projectsSlice.reducer;
