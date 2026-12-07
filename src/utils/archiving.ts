import { ArchivingArrayType, IProjectData } from '@@types/request';

export const sortArchivingListDesc = <T extends IProjectData>(data: ArchivingArrayType<T>): Array<[string, T[]]> => {
  return Object.entries(data).sort(([a], [b]) => Number(b) - Number(a));
};

export const getProjectIds = (projectsByGeneration: ArchivingArrayType<IProjectData>) =>
  Object.values(projectsByGeneration).flatMap((projects) => projects.map((project) => String(project.id)));
