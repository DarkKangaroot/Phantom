import { AppShell } from '@mantine/core';

type FooterLayoutProps = {
    currentYear: number
}

export default function FooterLayout({ currentYear }: FooterLayoutProps) {
    return (
        <AppShell.Footer p="sm">
            <div className="text-center text-sm">
                © {currentYear} Phantom Code Generator by Jouchi Winchester.
            </div>
        </AppShell.Footer>
    )
}