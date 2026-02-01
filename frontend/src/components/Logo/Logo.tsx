import { Flex, type FlexProps, theme, Typography } from "antd";
import { Link } from "react-router-dom";
import { type CSSProperties } from "react";

import "./styles.css";
import { useSelector } from "react-redux";
import type { RootState } from "../../redux/store";

type LogoProps = {
  color: CSSProperties["color"];
  imgSize?: {
    h?: number | string;
    w?: number | string;
  };
  asLink?: boolean;
  href?: string;
  isVisible?: boolean;
  bgColor?: CSSProperties["backgroundColor"];
} & Partial<FlexProps>;

export const Logo = ({
  asLink,
  color,
  href,
  imgSize,
  bgColor,
  isVisible = true,
  ...others
}: LogoProps) => {
  const {
    token: { borderRadius },
  } = theme.useToken();

  const { role } = useSelector((state: RootState) => state.user);

  const normalizedRole = role?.toLowerCase() || '';
  const isSuperAdmin = normalizedRole === "superadmin";
  const isSupplier = normalizedRole === "supplier";

  const panelLabel = isSuperAdmin ? "Super Admin Panel" : isSupplier ? "Supplier Panel" : "User Panel";

  return asLink ? (
    <Link to={href || "#"}>
      <Flex gap={others.gap || "small"} align="flex-start" {...others}>
        {isVisible && (
          <Typography.Title
            level={5}
            type="secondary"
            style={{
              margin: 0,
              padding: `4px 8px`,
              backgroundColor: bgColor,
              borderRadius,
            }}
          >
            {panelLabel}
          </Typography.Title>
        )}
      </Flex>
    </Link>
  ) : (
    <Flex gap={others.gap || "small"} align="center" {...others}>
      <img
        src="/logo-no-background.png"
        alt="design sparx logo"
        height={imgSize?.h || 48}
      />
      {isVisible && (
        <Typography.Title
          level={4}
          type="secondary"
          style={{
            color,
            margin: 0,
            padding: `4px 8px`,
            backgroundColor: bgColor,
            borderRadius,
          }}
        >
          {panelLabel}
        </Typography.Title>
      )}
    </Flex>
  );
};
