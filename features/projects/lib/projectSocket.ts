import type { LiveStatusEvent, ProjectListItem } from "../types";
import { isProjectStatus } from "./projectStatus";

type SocketProject = Pick<ProjectListItem, "id" | "status" | "progress">;

interface SocketCallbacks {
  onOpen: (source: LiveStatusEvent["source"]) => void;
  onEvent: (event: LiveStatusEvent) => void;
  onClose: () => void;
}

export interface ProjectSocket {
  close: () => void;
}

const WS_URL =
  process.env.NEXT_PUBLIC_PROJECT_WS_URL ?? "ws://localhost:3001";

function parseEvent(raw: string): LiveStatusEvent | null {
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;

    if (data.type !== "project.status.updated") return null;
    if (typeof data.projectId !== "string") return null;
    if (!isProjectStatus(data.status)) return null;

    const progress =
      typeof data.progress === "number"
        ? Math.min(100, Math.max(0, Math.round(data.progress)))
        : 0;

    return {
      projectId: data.projectId,
      status: data.status,
      progress,
      updatedAt:
        typeof data.updatedAt === "string"
          ? data.updatedAt
          : new Date().toISOString(),
      source: data.source === "simulated" ? "simulated" : "websocket",
    };
  } catch {
    return null;
  }
}

class ResilientProjectSocket implements ProjectSocket {
  private realSocket: WebSocket | null = null;
  private projects: SocketProject[];
  private callbacks: SocketCallbacks;
  private closed = false;

  constructor(projects: SocketProject[], callbacks: SocketCallbacks) {
    this.projects = projects;
    this.callbacks = callbacks;
    this.connect();
  }

  private connect() {
    try {
      this.realSocket = new WebSocket(WS_URL);
    } catch {
      this.callbacks.onClose();
      return;
    }

    this.realSocket.addEventListener("open", () => {
      this.realSocket?.send(
        JSON.stringify({
          type: "subscribe",
          projects: this.projects,
        }),
      );
      this.callbacks.onOpen("websocket");
    });

    this.realSocket.addEventListener("message", (event) => {
      if (typeof event.data !== "string") return;
      const parsed = parseEvent(event.data);
      if (!parsed) return;

      this.remember(parsed);
      this.callbacks.onEvent(parsed);
    });

    this.realSocket.addEventListener("error", () => {
      if (this.closed) return;
      this.realSocket?.close();
      this.realSocket = null;
      this.callbacks.onClose();
    });

    this.realSocket.addEventListener("close", () => {
      if (this.closed) return;
      this.realSocket = null;
      this.callbacks.onClose();
    });
  }

  private remember(event: LiveStatusEvent) {
    const project = this.projects.find(
      (item) => item.id === event.projectId,
    );
    if (!project) return;

    project.status = event.status;
    project.progress = event.progress;
  }

  close() {
    this.closed = true;
    this.realSocket?.close();
    this.realSocket = null;
    this.callbacks.onClose();
  }
}

export function createProjectSocket(
  projects: SocketProject[],
  callbacks: SocketCallbacks,
): ProjectSocket {
  if (typeof window === "undefined" || projects.length === 0) {
    return { close: () => undefined };
  }

  return new ResilientProjectSocket(projects, callbacks);
}
