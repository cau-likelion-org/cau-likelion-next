import { useMemo, useState } from 'react';
import styled from 'styled-components';

import Card from '@common/card/Card';
import AwardBanner from '@common/card/AwardBanner';
import { FieldDescription } from '@common/fieldStatus/FieldStatus';
import Checkbox from '@common/checkbox/Checkbox';
import ContentBadge from '@common/badge/ContentBadge';
import PaginationNavigation from '@common/pagination/PaginationNavigation';
import ListboxSelect from '@common/select/ListboxSelect';
import { toGenerationOptions } from '@utils/index';
import { PROJECT_CATEGORY_OPTIONS } from '@utils/constant';
import { Black, Fill } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';
import usePagedItems from 'src/hooks/usePagedItems';

export interface FeaturedProject {
  id: string;
  name: string;
  generation: string;
  category: string;
  selected: boolean;
  thumbnail: string;
  banner: string;
}

export const MIN_EXPOSED_PROJECT_COUNT = 5;

export const isProjectSelectionInvalid = (projects: FeaturedProject[]) =>
  projects.filter((project) => project.selected).length < MIN_EXPOSED_PROJECT_COUNT;

const ALL_OPTION = '전체';
const CATEGORY_OPTIONS = [ALL_OPTION, ...PROJECT_CATEGORY_OPTIONS];
const PAGE_SIZE = 9;

const ProjectSection = ({
  projects,
  onChange,
  showErrors,
  disabled = false,
}: {
  projects: FeaturedProject[];
  onChange: (projects: FeaturedProject[]) => void;
  showErrors: boolean;
  disabled?: boolean;
}) => {
  const [generationFilter, setGenerationFilter] = useState(ALL_OPTION);
  const [categoryFilter, setCategoryFilter] = useState(ALL_OPTION);

  const generationOptions = useMemo(
    () => [ALL_OPTION, ...toGenerationOptions(projects.map((project) => parseInt(project.generation, 10)))],
    [projects],
  );

  const filteredProjects = useMemo(
    () =>
      projects.filter((project) => {
        const matchGeneration = generationFilter === ALL_OPTION || project.generation === generationFilter;
        const matchCategory = categoryFilter === ALL_OPTION || project.category === categoryFilter;
        return matchGeneration && matchCategory;
      }),
    [projects, generationFilter, categoryFilter],
  );

  const { currentPage, totalPage, pageItems: pagedProjects, setPage } = usePagedItems(filteredProjects, PAGE_SIZE);

  const toggleProject = (id: string) => {
    onChange(projects.map((project) => (project.id === id ? { ...project, selected: !project.selected } : project)));
  };

  return (
    <Section>
      <TitleRow tabIndex={-1} aria-invalid={showErrors && isProjectSelectionInvalid(projects)}>
        <Title>랜딩페이지 노출 프로젝트 선택</Title>
        {showErrors && isProjectSelectionInvalid(projects) && (
          <FieldDescription $status="negative">
            노출 프로젝트는 최소 {MIN_EXPOSED_PROJECT_COUNT}개 이상 선택해 주세요.
          </FieldDescription>
        )}
      </TitleRow>
      <FilterRow>
        <ListboxSelect
          heading="기수 구분"
          options={generationOptions}
          value={generationFilter}
          onChange={(value) => {
            setGenerationFilter(value);
            setPage(1);
          }}
        />
        <ListboxSelect
          heading="프로젝트 구분"
          options={CATEGORY_OPTIONS}
          value={categoryFilter}
          onChange={(value) => {
            setCategoryFilter(value);
            setPage(1);
          }}
        />
      </FilterRow>
      <CardGrid>
        {pagedProjects.map((project) => (
          <ProjectCard
            key={project.id}
            title={project.name}
            thumbnailSrc={project.thumbnail}
            thumbnailAlt={project.name}
            thumbnailRatio={246 / 138.375}
            thumbnailOverlay={project.banner && <AwardBanner text={project.banner} />}
            bottomContent={
              <CardFooter>
                <BadgeRow>
                  <ContentBadge text={project.generation} color="accent" size="small" />
                  <ContentBadge text={project.category} color="accent" size="small" />
                </BadgeRow>
                <Checkbox
                  checked={project.selected}
                  onChange={() => toggleProject(project.id)}
                  ariaLabel={`${project.name} 노출 여부`}
                  readOnly={disabled}
                />
              </CardFooter>
            }
          />
        ))}
      </CardGrid>
      <PaginationRow>
        <PaginationNavigation
          variant="extended"
          currentPage={currentPage}
          totalPage={totalPage}
          onPageChange={setPage}
        />
      </PaginationRow>
    </Section>
  );
};

export default ProjectSection;

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: 34px;
  width: 100%;
`;

const TitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const Title = styled.h3`
  flex-shrink: 0;
  margin: 0;
  color: ${Black.b900};
  ${typographyCss(Typography.title3.bold)}
`;

const FilterRow = styled.div`
  display: flex;
  gap: 20px;
`;

const CardGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px 20px;
  width: 100%;
`;

const ProjectCard = styled(Card)`
  padding: 12px;
  border-radius: 16px;
  background-color: ${Fill.normal};
`;

const CardFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
`;

const BadgeRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`;

const PaginationRow = styled.div`
  display: flex;
  justify-content: center;
  width: 100%;
  padding-top: 12px;
`;
