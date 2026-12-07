/**
 * Phase labels for the M0 shell. From M1 these come from the `data/phases/*.json`
 * files fetched at startup (SPEC.md §6.1); nothing else should hardcode them.
 */
export interface PhaseStub {
  id: string
  tabLabel: string
  title: string
  purpose: string
}

export const phases: PhaseStub[] = [
  {
    id: 'phase-ideation',
    tabLabel: 'Ideation',
    title: 'Ideation',
    purpose: 'Help writers find and refine ideas, and get them started.',
  },
  {
    id: 'phase-initial-review',
    tabLabel: 'Initial review',
    title: 'Initial review',
    purpose: 'Ensure the content aligns with the intended audience, purpose, and technical scope.',
  },
  {
    id: 'phase-technical-accuracy',
    tabLabel: 'Accuracy',
    title: 'Technical accuracy review',
    purpose: 'Verify that technical claims, explanations, and code samples are correct.',
  },
  {
    id: 'phase-readability',
    tabLabel: 'Readability',
    title: 'Readability review',
    purpose: 'Optimize for clarity, conciseness, and engagement while ensuring consistency.',
  },
  {
    id: 'phase-final-pass',
    tabLabel: 'Final pass',
    title: 'Final editorial & formatting pass',
    purpose: 'Ensure polish, consistency, and compliance with style guides.',
  },
]
