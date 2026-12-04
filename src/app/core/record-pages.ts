import { absencesPage, warningsPage } from '../features/documents/document-pages';
import { employeesPage, internsPage } from '../features/people/people-pages';
import { benefitsPage } from '../features/benefits/benefits-page';
import { vacanciesPage } from '../features/vacancies/vacancies-page';
import { usersPage } from '../features/users/users-page';
import { punchesPage } from '../features/time/punches-page';
import { Collection, RecordPage } from './models';

export const recordPages: Record<Collection, RecordPage> = {
  absences: absencesPage, warnings: warningsPage, employees: employeesPage, interns: internsPage,
  benefits: benefitsPage, vacancies: vacanciesPage, users: usersPage, punches: punchesPage
};
