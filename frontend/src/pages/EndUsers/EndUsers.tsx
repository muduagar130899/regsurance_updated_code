import { Table, Typography } from "antd";

const { Title } = Typography;

const dataSource = [
  {
    id: "1", // Unique key for each row
    name: "John Doe",
    contact: "+1-95869853",
    since: Date.now(),
    lastDownload: Date.now(),
  },
];

export const EndUsers = () => {
  const columns = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
    },
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
    },
    {
      title: "Contact",
      dataIndex: "contact",
      key: "contact",
    },
    {
      title: "Since",
      dataIndex: "since",
      key: "since",
      // eslint-disable-next-line
      render: (_: any, record: any) =>
        new Date(record.since).toLocaleDateString(),
    },
    {
      title: "Last Download",
      dataIndex: "lastDownload",
      key: "lastDownload",
      // eslint-disable-next-line
      render: (_: any, record: any) =>
        new Date(record.lastDownload).toLocaleDateString(),
    },
  ];

  return (
    <div>
      <Title level={3}>End Users</Title>

      <Table columns={columns} dataSource={dataSource} size="small" scroll={{ x: 'max-content' }} />
    </div>
  );
};
