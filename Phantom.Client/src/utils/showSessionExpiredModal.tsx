
import { modals } from "@mantine/modals";
import { Button, Text, Group } from "@mantine/core";
import { removeLocalStorage } from "@/utils/localStorage.utils";
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from "@/utils/jwtToken.utils";

export default function showSessionExpiredModal() {
  const currentPath = window.location.pathname;

  modals.open({
    title: "Session Expired",
    centered: true,
    withCloseButton: false,
    closeOnClickOutside: false,
    closeOnEscape: false,
    children: (
      <>
        <Text size="sm">Please login again.</Text>
        <Group justify="flex-end" mt="md">
          <Button
            color="green"
            onClick={() => {
              modals.closeAll();
              removeLocalStorage(ACCESS_TOKEN_KEY);
              removeLocalStorage(REFRESH_TOKEN_KEY);
              window.location.href = `/login?returnPath=${currentPath}`;
            }}
          >
            OK
          </Button>
        </Group>
      </>
    ),
  });
}