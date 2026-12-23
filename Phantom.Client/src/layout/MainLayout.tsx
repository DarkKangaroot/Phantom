import { AppShell, Card } from '@mantine/core';

import { useDisclosure } from '@mantine/hooks';
import { IconHome } from '@tabler/icons-react';

import { Outlet,  } from "react-router-dom";

import HeaderLayout from "./HeaderLayout"
import SideLayout from "./SideLayout"
import FooterLayout from "./FooterLayout"

type MenuItems = {
  route: string
  label: string,
  icon: React.JSX.Element
}
const menuItems: MenuItems[] = [
  {
    route: "/",
    label: "Home",
    icon: <IconHome size={18} />
  },
]

export default function MainLayout() {
  const currentYear = new Date().getFullYear();
  const [ opened, { toggle }] = useDisclosure();
  
  return (
    <AppShell
      header={{ height: 70 }}
      navbar={{
        width: 250,
        breakpoint: 'sm',
        collapsed: { mobile: !opened, desktop: !opened },
      }}
      footer={{ height: 50 }}
      padding="lg"
    >
     <HeaderLayout opened={opened} toggle={toggle}/>
     <SideLayout menuItems={menuItems} toggle={toggle}/>

      <AppShell.Main>
        <Card shadow="md" padding="md" className='p-[24px] min-h-[500px]'>
          <Outlet />
        </Card>
      </AppShell.Main>
      <FooterLayout currentYear={currentYear}/>
    </AppShell>
  );
}
