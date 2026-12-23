import { DateInput, type DateInputProps } from "@mantine/dates";
export default function CustomDatePicker(props: DateInputProps) {
    return (
        <DateInput
            firstDayOfWeek={0}
            {...props}
        />
    )
}