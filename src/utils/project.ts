import type { ProjectListItem, ProjectsByGeneration } from 'src/apis/project';

export const sortGenerationsDesc = (data: ProjectsByGeneration): Array<[string, ProjectListItem[]]> => {
  return Object.entries(data).sort(([a], [b]) => Number(b) - Number(a));
};

export const getProjectIds = (projectsByGeneration: ProjectsByGeneration) =>
  Object.values(projectsByGeneration).flatMap((projects) => projects.map((project) => String(project.id)));
