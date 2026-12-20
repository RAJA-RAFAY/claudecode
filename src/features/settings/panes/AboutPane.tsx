import { Group, Row } from '../Row';
import { api, has, isExtension, isFirefox } from '@/lib/browser';

/** Honest reporting of what the extension can and cannot reach here. */
export function AboutPane() {
  const version = api?.runtime?.getManifest?.().version ?? '1.0.0';
  const supports = (ok: boolean) => (ok ? 'Available' : 'Not available');

  return (
    <>
      <div className="about-head">
        <img src="/icons/icon-128.png" width={72} height={72} alt="" className="about-icon" />
        <div>
          <h2 className="t-title">GlassOS</h2>
          <p className="t-caption">Version {version}</p>
          <p className="about-blurb">
            A macOS-inspired Liquid Glass environment for the surfaces a browser extension is
            allowed to own.
          </p>
        </div>
      </div>

      <Group title="This browser">
        <Row title="Runtime">
          <span className="st-badge">
            {isExtension ? (isFirefox ? 'Firefox add-on' : 'Chromium extension') : 'Web page'}
          </span>
        </Row>
        <Row title="Side panel" sub="Chromium calls it a side panel; Firefox calls it a sidebar.">
          <span className="st-badge">{supports(has.sidePanel() || has.sidebarAction())}</span>
        </Row>
        <Row title="Cached favicons" sub="Chromium can serve its own cached icons. Firefox cannot, so GlassOS draws monograms instead.">
          <span className="st-badge">{supports(has.favicons())}</span>
        </Row>
        <Row title="Backdrop filter" sub="The blur behind every glass surface.">
          <span className="st-badge">
            {supports(CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)'))}
          </span>
        </Row>
      </Group>

      <Group title="What an extension cannot do">
        <div className="row row--stacked">
          <p className="about-limits">
            GlassOS restyles the pages it owns: the new tab, this settings window, the toolbar popup
            and the side panel. It cannot restyle the browser's own window frame, tab strip, address
            bar or native menus. No extension can, on any of these browsers. Anything claiming
            otherwise is replacing the whole browser, not extending it. If you want the window
            chrome to match as well, that needs a desktop application wrapping a browser engine,
            which this codebase is structured to allow as a second phase: the design system, state
            layer and feature components are free of extension APIs, and everything that touches
            them goes through one adapter module.
          </p>
        </div>
      </Group>

      <Group title="Credits">
        <Row title="Icons" sub="Lucide, ISC licensed." />
        <Row title="Weather" sub="Open-Meteo, free for non-commercial use, no account needed." />
        <Row title="Wallpapers" sub="Drawn with CSS gradients in this repository. No third-party image assets." />
        <Row title="Typefaces" sub="Your system's own. SF Pro where macOS provides it, otherwise Inter or the platform UI face." />
      </Group>

      <p className="st-note">
        GlassOS is an independent project inspired by macOS. It is not affiliated with, endorsed by,
        or connected to Apple Inc., and ships none of Apple's trademarks or artwork.
      </p>
    </>
  );
}
