import { ArchivingArrayType, ArchivingProject } from '@@types/request';

export const sortArchivingListDesc = <T extends ArchivingProject>(
  data: ArchivingArrayType<T>,
): Array<[string, T[]]> => {
  return Object.entries(data).sort(([a], [b]) => Number(b) - Number(a));
};

export const getProjectIds = (projectsByGeneration: ArchivingArrayType<ArchivingProject>) =>
  Object.values(projectsByGeneration).flatMap((projects) => projects.map((project) => String(project.id)));
