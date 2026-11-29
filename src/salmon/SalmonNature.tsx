import { FC } from 'react';

import styles from './SalmonNature.module.css';

// The Pocket Nature diorama is a self-contained page (public/salmon-3d.html, built by pocket-nature/salmon/build.py).
// It runs its own WebGL engine, so it is embedded as is rather than ported to React. Its floating icons start below
// the app's burger, which floats over its top-left corner.
const SalmonNature: FC = () => (
  <div className={styles.frame}>
    <iframe
      className={styles.page}
      src="/salmon-3d.html"
      title="Salmon life cycle in 3D: a Pocket Nature diorama of an imaginary salmon creek"
      allow="fullscreen"
    />
  </div>
);

export default SalmonNature;
