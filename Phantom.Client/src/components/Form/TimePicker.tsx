import { getTimeRange, TimePicker, type TimePickerProps } from "@mantine/dates";
import { useEffect, useRef } from "react";

export default function CustomTimePicker(props: TimePickerProps) {
    const amPmRef = useRef<HTMLSelectElement>(null);
    useEffect(() => {
        const el = amPmRef.current;
        if (!el) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            const allowedKeys = ['a', 'A', 'p', 'P', 'Tab', 'Backspace', 'Delete', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
            if (!allowedKeys.includes(event.key)) {
                event.preventDefault();
            }
        };

        el.addEventListener('keydown', handleKeyDown);
        return () => el.removeEventListener('keydown', handleKeyDown);
    }, []);
    return (
        <TimePicker
            maxDropdownContentHeight={300}
            presets={[
                { label: 'Early Morning', values: getTimeRange({ startTime: '00:00:00', endTime: '05:30:00', interval: '00:30:00' }) },
                { label: 'Morning', values: getTimeRange({ startTime: '06:00:00', endTime: '11:30:00', interval: '00:30:00' }) },
                { label: 'Afternoon', values: getTimeRange({ startTime: '12:00:00', endTime: '17:30:00', interval: '00:30:00' }) },
                { label: 'Evening', values: getTimeRange({ startTime: '18:00:00', endTime: '23:30:00', interval: '00:30:00' }) },
            ]}
            amPmRef={amPmRef}
            {...props}
        />
    )
}