import { Box, Container, Menu, UnstyledButton, rem } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconBatteryCharging2,
  IconFish,
  IconMenu2,
  IconMountain,
  IconWind,
  IconX,
  TablerIcon,
} from '@tabler/icons-react';
import type { GetStaticPaths, GetStaticProps, NextPage } from 'next';
import Link from 'next/link';
import { FC } from 'react';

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
  Page: FC;
  // full-bleed pages fill the whole window, with no padding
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

const DEFAULT_TOY = 'salmon-3d';

interface Props {
  // the toy in the URL: /battery, /speedometer, /salmon or /salmon-3d (the bare / shows DEFAULT_TOY)
  slug: string;
}

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: [{ params: { slug: [] } }, ...TOYS.map((t) => ({ params: { slug: [t.value] } }))],
  fallback: false,
});

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const slug = (params?.slug as string[] | undefined)?.[0] ?? DEFAULT_TOY;
  return { props: { slug } };
};

const Home: NextPage<Props> = ({ slug }) => {
  const [menuOpen, menu] = useDisclosure(false);
  const toy = TOYS.find((t) => t.value === slug) ?? TOYS[0];

  return (
    <Box mih="100dvh">
      {/* No header or sidebar: a burger floats at the top left and opens the list of toys in a popover. */}
      <Menu
        opened={menuOpen}
        onChange={menu.toggle}
        position="bottom-start"
        offset={8}
        shadow="md"
        radius="md"
        width={200}
      >
        <Menu.Target>
          <UnstyledButton className={styles.floating} aria-label="Toys">
            {menuOpen ? <IconX size={20} stroke={1.9} /> : <IconMenu2 size={20} stroke={1.9} />}
          </UnstyledButton>
        </Menu.Target>
        <Menu.Dropdown>
          {TOYS.map(({ value, label, colour, Icon }) => (
            <Menu.Item
              key={value}
              component={Link}
              href={`/${value}`}
              leftSection={
                <Icon color={colour} stroke={1.8} style={{ width: rem(18), height: rem(18) }} />
              }
              fw={value === toy.value ? 700 : 400}
              bg={value === toy.value ? 'var(--mantine-color-gray-1)' : undefined}
              aria-current={value === toy.value ? 'page' : undefined}
            >
              {label}
            </Menu.Item>
          ))}
        </Menu.Dropdown>
      </Menu>

      {toy.fullBleed ? (
        <toy.Page />
      ) : (
        // room at the top for the floating burger
        <Container size="lg" pt={64} pb="md">
          <toy.Page />
        </Container>
      )}
    </Box>
  );
};

export default Home;
