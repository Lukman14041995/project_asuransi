import { readFileSync, writeFileSync } from 'node:fs';
const dir = 'C:/Users/merlys.juana/Downloads/SurveyDashboard/survey-risk-management-main/src/assets/';
writeFileSync(dir + 'cover-survey.b64', readFileSync(dir + 'cover-survey.jpeg').toString('base64'));
writeFileSync(dir + 'background-survey.b64', readFileSync(dir + 'background-survey.jpeg').toString('base64'));
console.log('ok');
