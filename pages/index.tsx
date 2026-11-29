import { AppShell, Burger, Container, Group, NavLink, Text, rem } from '@mantine/core';
import { useDisclosure, useMediaQuery } from '@mantine/hooks';
import {
  IconBatteryCharging2,
  IconFish,
  IconMountain,
  IconWind,
  TablerIcon,
} from '@tabler/icons-react';
import type { NextPage } from 'next';
import { FC, useState } from 'react';

import Battery from '@/battery/Battery';
import styles from '@/common/AppNav.module.css';
import SalmonLifeCycle from '@/salmon/SalmonLifeCycle';
import SalmonNature from '@/salmon/SalmonNature';
import Speedometer from '@/speedometer/Speedometer';

interface Toy {
  value: string;
  label: string;
  colour: string;
  Icon: TablerIcon;
  Page: FC<{ navOpen?: boolean }>;
  // full-bleed pages fill the whole area beside the sidebar, with no padding
  fullBleed?: boolean;
}

const TOYS: Toy[] = [
  {
    value: 'battery',
    label: 'Battery',
    colour: 'green',
    Icon: IconBatteryCharging2,
    Page: Battery,
  },
  { value: 'speedometer', label: 'Speedometer', colour: 'red', Icon: IconWind, Page: Speedometer },
  { value: 'salmon', label: 'Salmon', colour: '#e8590c', Icon: IconFish, Page: SalmonLifeCycle },
  {
    value: 'salmon-3d',
    label: 'Salmon 3D',
    colour: '#2f7f6f',
    Icon: IconMountain,
    Page: SalmonNature,
    fullBleed: true,
  },
];

const NAV_WIDTH = 180;

const Home: NextPage = () => {
  const [active, setActive] = useState(TOYS[0].value);
  const small = useMediaQuery('(max-width: 48em)');
  // On a phone the sidebar starts closed and opens over the page; on a desktop it starts open beside it.
  const [mobileOpen, mobile] = useDisclosure(false);
  const [desktopOpen, desktop] = useDisclosure(true);
  const toy = TOYS.find((t) => t.value === active) ?? TOYS[0];
  const open = small ? mobileOpen : desktopOpen;
  const toggle = small ? mobile.toggle : desktop.toggle;

  const choose = (value: string) => {
    setActive(value);
    mobile.close();
  };

  return (
    <AppShell
      navbar={{
        width: NAV_WIDTH,
        breakpoint: 'sm',
        collapsed: { mobile: !mobileOpen, desktop: !desktopOpen },
      }}
      padding={toy.fullBleed ? 0 : 'md'}
    >
      {/* No header: when the sidebar is closed, a small burger floats over the page's top-left corner. */}
      {!open && (
        <div className={styles.floating}>
          <Burger
            opened={false}
            onClick={toggle}
            size={18}
            color="#2f3a33"
            aria-label="Open navigation"
          />
        </div>
      )}

      <AppShell.Navbar p={6}>
        <Group gap="xs" px={6} py={4} mb={4}>
          <Burger opened onClick={toggle} size="sm" aria-label="Close navigation" />
          <Text fw={700} size="sm">
            Toys
          </Text>
        </Group>
        {TOYS.map(({ value, label, colour, Icon }) => (
          <NavLink
            key={value}
            label={label}
            active={value === active}
            onClick={() => choose(value)}
            leftSection={
              <Icon color={colour} stroke={1.8} style={{ width: rem(18), height: rem(18) }} />
            }
            styles={{ root: { borderRadius: rem(6) }, label: { fontSize: rem(14) } }}
          />
        ))}
      </AppShell.Navbar>

      <AppShell.Main>
        {toy.fullBleed ? (
          <toy.Page navOpen={open} />
        ) : (
          <Container size="lg" py="md">
            <toy.Page />
          </Container>
        )}
      </AppShell.Main>
    </AppShell>
  );
};

export default Home;
