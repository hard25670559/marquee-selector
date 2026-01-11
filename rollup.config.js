import typescript from '@rollup/plugin-typescript';
import postcss from 'rollup-plugin-postcss';
import terser from '@rollup/plugin-terser';
import cssnano from 'cssnano';

export default {
  input: 'src/index.ts',
  output: [
    {
      file: 'dist/index.mjs',
      format: 'es',
      sourcemap: true
    },
    {
      file: 'dist/index.cjs',
      format: 'cjs',
      sourcemap: true,
      exports: 'named'
    },
    {
      file: 'dist/index.iife.js',
      format: 'iife',
      name: 'MarqueeSelector',
      sourcemap: true
    }
  ],
  plugins: [
    typescript({
      tsconfig: './tsconfig.json',
      declaration: true,
      declarationDir: './dist'
    }),
    postcss({
      extract: 'marquee-selector.css',
      plugins: [
        cssnano({
          preset: ['default', {
            discardComments: { removeAll: true },  // 移除註解
            normalizeWhitespace: false,  // 保留空白
            minifyFontValues: false,  // 不壓縮字體值
            minifyGradients: false,  // 不壓縮漸層
            reduceIdents: false,  // 不壓縮標識符
            zindex: false,  // 不優化 z-index
            discardUnused: false,  // 不刪除未使用的規則
          }]
        })
      ]
    }),
    terser({
      mangle: false,  // 不縮短變數名稱
      format: {
        beautify: true,  // 保持可讀格式
        indent_level: 2,  // 縮排 2 個空格
        // comments: 'all'  // 保留所有註釋
      },
      compress: {
        defaults: false,  // 關閉所有默認壓縮
        pure_funcs: ['console.log', 'console.debug', 'console.info'],  // 只移除指定的 console 方法
        drop_debugger: true  // 移除 debugger 語句
      }
    })
  ]
};
