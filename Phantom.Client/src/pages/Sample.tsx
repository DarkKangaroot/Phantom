import TestForm from "@/components/TestForm";

import { IconPencil, IconTrash, IconPlus } from '@tabler/icons-react';
import { Badge, Button, ActionIcon, useMantineColorScheme  } from '@mantine/core';
import ServerSideTable from "@/components/Form/ServerSideTable";
// import showSessionExpiredModal from "@/utils/showSessionExpiredModal";
import type { TableColumn } from "@/types/TableColumns";
import { useEffect, useState } from "react";
import useRequest from "@/services/useRequest";
import type { TableData } from "@/types/TableData";
type TestEmployee = {
  fname: string;
  lname: string;
  mname: string;
  birthDate: string;
  gender: string;
  time: string;
  email: string;
  status: "Active" | "Inactive"
}

const columns: TableColumn<TestEmployee>[] = [
  {
    prop: "",
    label: "",
    render: () => (
      <Button.Group>
        <Button variant="filled" size="xs">
          <IconPencil size="18" />
        </Button>
        <Button variant="filled" size="xs" color="red">
          <IconTrash size="18" />
        </Button>
      </Button.Group>
    )
  },
  {
    prop: "lname",
    label: "Last Name",
  },
  {
    prop: "fname",
    label: "First Name",
  },
  {
    prop: "mname",
    label: "Middle Name",
  },
  {
    prop: "email",
    label: "Email",
  },
  {
    prop: "birthDate",
    label: "Birth Date",
    render: (row) => (
      row.birthDate
    )
  },
  {
    prop: "gender",
    label: "Gender",
  },
  {
    prop: "status",
    label: "Status",
    render: (row) => (
      <Badge color={row.status === "Active" ? "green" : "red"}>
        {row.status}
      </Badge>
    )
  },
]



export default function Sample() {
  const [ isShowForm, setShowForm] = useState(false)
  const { colorScheme } = useMantineColorScheme();
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10
  })
  const [serverSideTableData, setServerSideTableData] = useState<TableData<TestEmployee>>({
    data: [],
    totalData: 0,
    totalPages: 0,
  })
  const onServerSideTablePageChange = (page: number) => {
    if (page === pagination.page) return
    const updated = { ...pagination, page };
    setPagination(updated)
    console.log(updated)
  }
  const onServerSideTablePageSizeChange = (pageSize: number) => {
    if (pageSize === pagination.pageSize) return
    const updated = { ...pagination, pageSize };
    setPagination(updated)
    console.log(updated)
  }
  const fetchTest = async () => {
    const { data } = await useRequest.get<TableData<TestEmployee>>(`/testRequest.json`);
    data.totalPages = 2;
    setServerSideTableData(data);
    console.log(data);

  }
  useEffect(() => {
    console.log('mounted');
    fetchTest();
    // return () => {
    //   console.log('about to unmount — cleanup here');
    // };
  }, []);
  return (
    <div>
      <h1>Sample Page</h1>
      <div className="grid grid-cols-1 gap-2">
        <div>
          <ActionIcon variant={ colorScheme === "dark" ? "outline" : "filled" } radius="xl" onClick={() => setShowForm(!isShowForm)}>
            <IconPlus size="18" />
          </ActionIcon>
        </div>
        <div>
          <ServerSideTable
            data={serverSideTableData.data}
            columns={columns}
            page={pagination.page}
            pageSize={pagination.pageSize}
            totalRecords={serverSideTableData.totalData}
            totalPages={serverSideTableData.totalPages}
            onPageChange={onServerSideTablePageChange}
            onPageSizeChange={onServerSideTablePageSizeChange}
          />
        </div>
      </div>
      <TestForm isShowForm={isShowForm} setShowForm={setShowForm}/>
    </div>
  );
}
