/**
 * End-to-end through the real app UI against a real API + database.
 * Run with `npm run test:mobile` from the repo root (starts an in-memory
 * MongoDB and the Next.js server, then runs this with QUIZEN_API_URL set).
 */
import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import App from '../App';

jest.setTimeout(120_000);

const API = process.env.QUIZEN_API_URL as string;
const stamp = Date.now();
const teacher = { name: 'Integration Teacher', email: `teacher-${stamp}@app.test`, password: 'integration-pass-1' };
const learner = { name: 'Riya Kapoor', email: `riya-${stamp}@app.test`, password: 'integration-pass-1' };
let quizId = '';

async function call(path: string, init: { method?: string; body?: unknown; token?: string } = {}) {
  const res = await fetch(`${API}${path}`, {
    method: init.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Client': 'mobile',
      'X-Forwarded-For': '10.77.0.1',
      ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

beforeAll(async () => {
  // A teacher publishes a public quiz to the library
  const reg = await call('/api/auth/register', { method: 'POST', body: teacher });
  expect(reg.status).toBe(201);
  const created = await call('/api/quizzes', {
    method: 'POST',
    token: reg.body.token,
    body: {
      title: `Planets ${stamp}`,
      description: 'Two quick questions about the solar system.',
      category: 'Science',
      visibility: 'public',
      questions: [
        { question: 'Which planet is closest to the Sun?', options: ['Mercury', 'Venus', 'Mars'], answer: 'Mercury', explanation: 'Mercury orbits closest.' },
        { question: 'Which planet is known as the red planet?', options: ['Mars', 'Jupiter', 'Saturn'], answer: 'Mars' },
      ],
    },
  });
  expect(created.status).toBe(201);
  quizId = created.body.quiz.id;

  // Confirm prompts (sign out, submit) press their confirming button
  jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
    const confirm = buttons?.find(b => b.style === 'destructive') || buttons?.[buttons.length - 1];
    confirm?.onPress?.();
  });
});

test('a learner signs up, takes a quiz from the library and sees the result', async () => {
  render(<App />);

  // Sign up
  fireEvent.press(await screen.findByTestId('link-sign-up', {}, { timeout: 15_000 }));
  fireEvent.changeText(await screen.findByTestId('input-name'), learner.name);
  fireEvent.changeText(screen.getByTestId('input-email'), learner.email);
  fireEvent.changeText(screen.getByTestId('input-password'), learner.password);
  fireEvent.press(screen.getByTestId('button-sign-up'));
  expect(await screen.findByTestId('screen-home', {}, { timeout: 20_000 })).toBeTruthy();
  expect(await screen.findByText(/Riya/)).toBeTruthy();

  // Find the quiz in Explore
  fireEvent.press(screen.getByTestId('tab-Explore'));
  fireEvent.press(await screen.findByTestId(`quiz-${quizId}`, {}, { timeout: 20_000 }));

  // Start it
  expect(await screen.findByTestId('screen-quiz-start', {}, { timeout: 20_000 })).toBeTruthy();
  fireEvent.press(await screen.findByTestId('button-start', {}, { timeout: 20_000 }));

  // Answer both questions correctly
  expect(await screen.findByText('Which planet is closest to the Sun?', {}, { timeout: 20_000 })).toBeTruthy();
  fireEvent.press(screen.getByTestId('option-0'));
  fireEvent.press(screen.getByTestId('button-next'));
  expect(await screen.findByText('Which planet is known as the red planet?')).toBeTruthy();
  fireEvent.press(screen.getByTestId('option-0'));

  // Submit
  fireEvent.press(screen.getByTestId('button-submit'));
  const confirm = await screen.findByTestId('button-confirm-submit', {}, { timeout: 5_000 }).catch(() => null);
  if (confirm) fireEvent.press(confirm);

  // Result: 100% and the explanation is shown
  expect(await screen.findByTestId('screen-result', {}, { timeout: 30_000 })).toBeTruthy();
  await waitFor(() => expect(screen.getByTestId('result-score')).toHaveTextContent(/100/), { timeout: 20_000 });
  expect(await screen.findByText(/Mercury orbits closest/)).toBeTruthy();

  // The attempt is in My results
  fireEvent.press(screen.getByTestId('button-done'));
  fireEvent.press(await screen.findByTestId('tab-Results', {}, { timeout: 10_000 }));
  expect(await screen.findByText(`Planets ${stamp}`, {}, { timeout: 20_000 })).toBeTruthy();

  // Sign out returns to the sign-in screen
  fireEvent.press(screen.getByTestId('tab-Account'));
  fireEvent.press(await screen.findByTestId('button-sign-out', {}, { timeout: 10_000 }));
  expect(await screen.findByTestId('screen-sign-in', {}, { timeout: 15_000 })).toBeTruthy();
});

test("the quiz's author sees the learner's attempt in the results overview", async () => {
  render(<App />);

  fireEvent.changeText(await screen.findByTestId('input-email', {}, { timeout: 15_000 }), teacher.email);
  fireEvent.changeText(screen.getByTestId('input-password'), teacher.password);
  fireEvent.press(screen.getByTestId('button-sign-in'));
  expect(await screen.findByTestId('screen-home', {}, { timeout: 20_000 })).toBeTruthy();

  fireEvent.press(screen.getByTestId('tab-Tests'));
  fireEvent.press(await screen.findByTestId(`quiz-${quizId}`, {}, { timeout: 20_000 }));

  expect(await screen.findByTestId('screen-analytics', {}, { timeout: 20_000 })).toBeTruthy();
  expect(await screen.findByText(learner.name, {}, { timeout: 20_000 })).toBeTruthy();
});
