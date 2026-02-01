import { Layout } from 'antd';

import './index.scss';

const { Footer } = Layout;

type FooterNavProps = React.HTMLAttributes<HTMLDivElement>;

const FooterComponent = ({ ...others }: FooterNavProps) => {
  return (
    <Footer className="crm-footer" {...others}>
      © 2025 RegSurance (All rights reserved)
    </Footer>
  );
};

export default FooterComponent;
