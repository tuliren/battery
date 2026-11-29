import { FC, useEffect, useRef } from 'react';

import styles from './SalmonNature.module.css';

interface Props {
  // whether the app's sidebar is open; when it is closed its burger floats over the page's top-left corner
  navOpen?: boolean;
}

// The Pocket Nature diorama is a self-contained page (public/salmon-3d.html, built by pocket-nature/salmon/build.py).
// It runs its own WebGL engine, so it is embedded as is rather than ported to React.
const SalmonNature: FC<Props> = ({ navOpen = true }) => {
  const frame = useRef<HTMLIFrameElement>(null);

  // Tell the page whether the sidebar is closed, so it moves its floating icons below the app's burger.
  useEffect(() => {
    const post = () =>
      frame.current?.contentWindow?.postMessage(
        { type: 'salmon-nav', open: navOpen },
        window.location.origin
      );
    post();
    const node = frame.current;
    node?.addEventListener('load', post);
    return () => node?.removeEventListener('load', post);
  }, [navOpen]);

  return (
    <div className={styles.frame}>
      <iframe
        ref={frame}
        className={styles.page}
        src="/salmon-3d.html"
        title="Salmon life cycle in 3D: a Pocket Nature diorama of an imaginary salmon creek"
        allow="fullscreen"
      />
    </div>
  );
};

export default SalmonNature;
