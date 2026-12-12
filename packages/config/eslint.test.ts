import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import config from './eslint.config.js';

async function lint(code: string) {
  const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: config, cwd: import.meta.dirname });
  const results = await eslint.lintText(code, { filePath: 'Sample.tsx' });
  return (results[0]?.messages ?? []).map((m) => m.ruleId);
}

describe('shared eslint config', () => {
  it('rejects text written straight into JSX', async () => {
    expect(await lint('export const Greeting = () => <p>สวัสดี</p>;\n')).toContain('i18next/no-literal-string');
  });

  it('accepts translated text', async () => {
    const rules = await lint(
      "declare const t: (k: string) => string;\nexport const Greeting = () => <p>{t('x')}</p>;\n",
    );
    expect(rules).not.toContain('i18next/no-literal-string');
  });

  it('rejects any', async () => {
    expect(await lint('export const f = (x: any) => x;\n')).toContain('@typescript-eslint/no-explicit-any');
  });

  it('sends every form through the shared useZodForm and Form', async () => {
    expect(await lint("import { useForm } from 'react-hook-form';\nuseForm();\n")).toContain(
      'no-restricted-imports',
    );
    expect(await lint('export const F = () => <form />;\n')).toContain('no-restricted-syntax');
    expect(await lint('export const F = () => <form role="search" />;\n')).not.toContain(
      'no-restricted-syntax',
    );
  });

  it('checks hook rules', async () => {
    const code =
      "import { useState } from 'react';\nexport function Counter({ on }: { on: boolean }) {\n  if (on) { useState(0); }\n  return null;\n}\n";
    expect(await lint(code)).toContain('react-hooks/rules-of-hooks');
  });
});
