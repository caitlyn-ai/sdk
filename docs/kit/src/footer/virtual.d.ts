// The module caitlynFooter() (./integration.mjs) serves: the footer a build shows, as normaliseFooter
// (./storyblok.mjs) makes it. A site that imports it in its own components references this file, for example with
// `/// <reference types="@custom-d/caitlyn-docs-kit/footer/virtual" />` in its env.d.ts.
declare module 'virtual:caitlyn-footer' {
  export interface CaitlynFooterLink {
    label: string;
    /** Absolute: a page of caitlyn.ai, another site, mailto: or tel: */
    href: string;
    /** Opens in a new tab */
    external: boolean;
  }
  export interface CaitlynFooterItem extends CaitlynFooterLink {
    kind: 'link' | 'button';
  }
  export interface CaitlynFooterColumn {
    label: string;
    items: CaitlynFooterItem[];
  }
  export interface CaitlynFooterData {
    columns: CaitlynFooterColumn[];
    /** The bottom row, beside the copyright */
    secondary: CaitlynFooterLink[];
  }
  const footer: CaitlynFooterData;
  export default footer;
}
