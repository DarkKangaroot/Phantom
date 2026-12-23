import { AppShell, Burger, Switch, useMantineColorScheme } from '@mantine/core';
import { IconSun, IconMoonStars } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';


type Props = {
  opened: boolean,
  toggle: () => void
}

export default function HeaderLayout({ opened, toggle } : Props) {
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const navigate = useNavigate();
  return (
     <AppShell.Header>
        <div className="flex justify-between items-center p-5 bg-[#16A34A] text-white dark:!bg-[#2e2e2e]">
          <div className="flex items-center gap-5">
            <Burger opened={opened} onClick={toggle} color="white" />
            <span className="text-lg font-bold cursor-pointer" onClick={() => navigate("/")}>Phantom</span>
          </div>
          <div className="flex items-center">
            <Switch
              onChange={() => setColorScheme(colorScheme === 'dark' ? 'light' : 'dark')}
              onLabel={<IconSun size={16} color="var(--mantine-color-yellow-4)" />}
              offLabel={<IconMoonStars size={16} color="var(--mantine-color-blue-6)" />}
            />
          </div>
        </div>
      </AppShell.Header>
  );
}
