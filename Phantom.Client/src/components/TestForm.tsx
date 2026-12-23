// import React, { useState } from "react";
import { Button, TextInput, Group, Radio, Modal } from '@mantine/core';
import DatePicker from "@/components/Form/DatePicker"
import TimePicker from "@/components/Form/TimePicker"
import { useForm } from '@mantine/form';
// import DatePicker from "./Form/DatePicker"
// import TimePicker from "./Form/TimePicker"
// import { useEffect } from "react";
import dayjs from "dayjs";
import { useState } from 'react';
type TestForm = {
  fname: string;
  lname: string;
  mname: string;
  birthDate: string;
  gender: string;
  time: string
  email: string
};

type Props = {
  isShowForm: boolean
  setShowForm: (v: boolean) => void
}



export default function TestForm({ isShowForm, setShowForm }: Props) {
  const [ age, setAge ] = useState(0)
  const form = useForm<TestForm>({
    mode: 'uncontrolled',
    initialValues: {
      fname: "",
      mname: "",
      lname: "",
      birthDate: "",
      gender: "",
      time: "",
      email: ""
    },

    validate: {
      fname: (value) => (!value ? 'First Name is Required' : null),
      lname: (value) => (!value ? 'Last Name is Required' : null),
      mname: (value) => (!value ? 'Middle Name is Required' : null),
      birthDate: (value) => (!value ? 'Birth Date is Required' : null),
      gender: (value) => (!value ? 'Gender is Required' : null),
      time: (value) => (!value ? 'Time is Required' : null),
      email: (value) => (/^\S+@\S+$/.test(value) ? null : 'Invalid email'),
    },
  });
  const onFinish = (values: TestForm) => {
    console.log(values);
  };
  form.watch('birthDate', ({ value }) => {
    if (!value) return;
    const calculatedAge = dayjs().diff(value, 'year');
    setAge(calculatedAge);
  });

  return (
    <Modal opened={isShowForm} onClose={() => setShowForm(false)} yOffset="15vh" title="Test Form" size="xl">
      <form onSubmit={form.onSubmit(onFinish)}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <TextInput
            label="Last name"
            key={form.key('lname')}
            {...form.getInputProps('lname')}
            withAsterisk
          />
          <TextInput
            label="Middle name"
            key={form.key('mname')}
            {...form.getInputProps('mname')}
            withAsterisk
          />
          <TextInput
            label="First name"
            key={form.key('fname')}
            {...form.getInputProps('fname')}
            withAsterisk
          />
          <TextInput
            label="Email"
            key={form.key('email')}
            {...form.getInputProps('email')}
            withAsterisk
          />
          <DatePicker
            label="Birth Date"
            key={form.key('birthDate')}
            {...form.getInputProps('birthDate')}
            withAsterisk
            clearable
          />
          <TextInput
            label="Age"
            value={age}
            readOnly
          />
          <Radio.Group
            name="favoriteFramework"
            label="Gender"
            withAsterisk
            key={form.key('gender')}
            {...form.getInputProps('gender')}
          >
            <Group mt="xs">
              <Radio value="M" label="Male" />
              <Radio value="F" label="Female" />
            </Group>
          </Radio.Group>
          <TimePicker
            label="Test Time"
            format="12h"
            withDropdown
            withAsterisk
            clearable
            key={form.key('time')}
            {...form.getInputProps('time')}
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit" mt="lg">
            Submit
          </Button>
        </div>
      </form>
    </Modal>
  );
}