import { AppShell, NavLink, useMantineColorScheme } from '@mantine/core';
import { useLocation, useNavigate } from "react-router-dom";

type MenuItems = {
  route: string
  label: string,
  icon: React.JSX.Element
}

export default function SideLayout({ menuItems, toggle }: { menuItems: MenuItems[], toggle: () => void }) {
  const { colorScheme } = useMantineColorScheme();
  const navigate = useNavigate();
  const location = useLocation();

  const onClickLink = (route: string) => {
    navigate(route)
    toggle()
  }
  return (
    <AppShell.Navbar p="sm" className="!bg-[#16A34A] dark:!bg-[#2e2e2e]">
      {menuItems.map((x) => {
        let isActive = location.pathname === x.route;
        return (
          <NavLink
            key={x.route}
            label={x.label}
            leftSection={x.icon}
            active={isActive}
            onClick={() => onClickLink(x.route)}
            className="!text-white hover:!bg-[#166534] dark:hover:!bg-[#2e2e2e]"
            styles={{
              root: {
                backgroundColor: isActive && colorScheme !== "dark" ? '#166534' : undefined,
              },
            }}
          />
        );
      })}
    </AppShell.Navbar>
  )
}