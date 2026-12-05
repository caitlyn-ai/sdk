// Starlight's Expressive Code settings for the Caitlyn docs sites: code sits on cover-ground in both themes, under a
// header bar with its language and a copy button (styles/components.css), in monochrome (./code-theme.mjs). Long lines
// wrap, keeping their indent, so no example is cut off at the column's edge. Expressive Code raises any colour below
// 5.5:1. A site passes caitlynExpressiveCode() as Starlight's expressiveCode option.
import { caitlynCodeTheme } from './code-theme.mjs';

export const caitlynExpressiveCode = () => ({
  themes: [caitlynCodeTheme],
  defaultProps: { wrap: true, preserveIndent: true },
  useStarlightUiThemeColors: false,
  minSyntaxHighlightingColorContrast: 5.5,
  styleOverrides: {
    borderRadius: '12px', // --caitlyn-radius-code
    borderWidth: '0px', // one edge round the whole block instead (src/styles/components.css)
    borderColor: '#2e3331', // rule (dark)
    codeBackground: '#0a0c0b', // cover-ground
    codeForeground: '#ffffff', // cover-ink
    codeFontSize: 'var(--caitlyn-text-body)', // body, on the type scale (styles/caitlyn.css)
    codeLineHeight: '1.55', // body
    codePaddingBlock: '16px', // space-4
    codePaddingInline: '24px', // space-6
    uiFontFamily: "'Euclid Circular', Poppins, system-ui, sans-serif",
    uiFontSize: 'var(--caitlyn-text-kicker)', // kicker, on the type scale
    frames: {
      editorBackground: '#0a0c0b',
      editorTabBarBackground: '#0a0c0b',
      editorActiveTabBackground: '#0a0c0b',
      editorActiveTabForeground: '#ffffff',
      editorActiveTabIndicatorBottomColor: 'transparent',
      editorActiveTabIndicatorTopColor: 'transparent',
      editorTabBarBorderBottomColor: '#2e3331',
      terminalBackground: '#0a0c0b',
      terminalTitlebarBackground: '#0a0c0b',
      terminalTitlebarForeground: '#a8b0ad',
      terminalTitlebarBorderBottomColor: '#2e3331',
      terminalTitlebarDotsOpacity: '0',
      frameBoxShadowCssValue: 'none',
      inlineButtonForeground: '#ffffff',
      inlineButtonBorder: '#a8b0ad',
      tooltipSuccessBackground: '#ffffff',
      tooltipSuccessForeground: '#0a0c0b',
    },
  },
});
