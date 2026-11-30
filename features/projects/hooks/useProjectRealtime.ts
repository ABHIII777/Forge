"use client";

import * as React from "react";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { createProjectSocket } from "../lib/projectSocket";
import {
  liveStatusChanged,
  projectStatusReceived,
  selectAllProjects,
} from "../store/projectsSlice";

export function useProjectRealtime() {
  const dispatch = useAppDispatch();
  const projects = useAppSelector(selectAllProjects);
  const projectsRef = React.useRef(projects);

  React.useEffect(() => {
    projectsRef.current = projects;
  }, [projects]);

  const projectIds = projects
    .map((project) => project.id)
    .sort()
    .join("|");

  React.useEffect(() => {
    if (!projectIds) {
      dispatch(liveStatusChanged("disconnected"));
      return;
    }

    const socket = createProjectSocket(
      projectsRef.current.map(({ id, status, progress }) => ({
        id,
        status,
        progress,
      })),
      {
        onOpen: () => dispatch(liveStatusChanged("connected")),
        onEvent: (event) => dispatch(projectStatusReceived(event)),
        onClose: () => dispatch(liveStatusChanged("disconnected")),
      },
    );

    return () => socket.close();
  }, [dispatch, projectIds]);
}
