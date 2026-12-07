import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import storybookPlugin from 'eslint-plugin-storybook';

const config = [
  {
    ignores: ['node_modules/**', '.next/**'],
  },
  ...nextCoreWebVitals,
  ...storybookPlugin.configs['flat/recommended'],
  {
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXOpeningElement[name.name='Image']:not(:has(JSXAttribute[name.name='unoptimized']))",
          message:
            'next/image에는 unoptimized를 적어야 합니다. 외부 이미지를 Vercel에서 최적화하면 무료 플랜 변환 한도(월 5,000회)를 씁니다.',
        },
      ],
    },
  },
  {
    files: ['**/*.stories.@(ts|tsx|js|jsx|mjs|cjs)', '**/*.story.@(ts|tsx|js|jsx|mjs|cjs)'],
    rules: {
      'import/no-anonymous-default-export': 'off',
    },
  },
];

export default config;
