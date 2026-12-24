import focusEmblem from '../assets/images/power_focus_emblem_1798039171414.jpg';
import memoryEmblem from '../assets/images/power_memory_emblem_1798039171859.jpg';
import speedEmblem from '../assets/images/power_speed_emblem_1798039172459.jpg';
import masteryEmblem from '../assets/images/power_mastery_emblem_1798039171040.jpg';
import disciplineEmblem from '../assets/images/power_discipline_emblem_1798039173266.jpg';
import type { SkillCategory } from './studyGameData';

/**
 * Cohesive fine-art power emblems generated for every Study Game skill category.
 */
export const POWER_ARTWORK: Record<SkillCategory, string> = {
  focus: focusEmblem,
  memory: memoryEmblem,
  speed: speedEmblem,
  mastery: masteryEmblem,
  discipline: disciplineEmblem,
};
