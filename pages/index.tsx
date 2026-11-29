import { Container, Tabs, Title, rem } from '@mantine/core';
import { IconBatteryCharging2, IconFish, IconMountain, IconWind } from '@tabler/icons-react';
import type { NextPage } from 'next';

import Battery from '@/battery/Battery';
import SalmonLifeCycle from '@/salmon/SalmonLifeCycle';
import SalmonNature from '@/salmon/SalmonNature';
import Speedometer from '@/speedometer/Speedometer';

const iconStyle = { width: rem(30), height: rem(30) };
const iconStroke = 1.8;

const Home: NextPage = () => {
  return (
    <Container size="lg" py="xl">
      <Tabs defaultValue="battery">
        <Tabs.List grow justify="center">
          <Tabs.Tab
            leftSection={
              <IconBatteryCharging2 color="green" stroke={iconStroke} style={iconStyle} />
            }
            value="battery"
          >
            <Title c="green" order={2}>
              Battery
            </Title>
          </Tabs.Tab>
          <Tabs.Tab
            leftSection={<IconWind color="red" stroke={iconStroke} style={iconStyle} />}
            value="speedometer"
          >
            <Title c="red" order={2}>
              Speedometer
            </Title>
          </Tabs.Tab>
          <Tabs.Tab
            leftSection={<IconFish color="#e8590c" stroke={iconStroke} style={iconStyle} />}
            value="salmon"
          >
            <Title c="orange.8" order={2}>
              Salmon
            </Title>
          </Tabs.Tab>
          <Tabs.Tab
            leftSection={<IconMountain color="#2f7f6f" stroke={iconStroke} style={iconStyle} />}
            value="salmon-3d"
          >
            <Title c="teal.8" order={2}>
              Salmon 3D
            </Title>
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="battery">
          <Battery />
        </Tabs.Panel>

        <Tabs.Panel value="speedometer">
          <Speedometer />
        </Tabs.Panel>

        <Tabs.Panel value="salmon">
          <SalmonLifeCycle />
        </Tabs.Panel>

        <Tabs.Panel value="salmon-3d">
          <SalmonNature />
        </Tabs.Panel>
      </Tabs>
    </Container>
  );
};

export default Home;
