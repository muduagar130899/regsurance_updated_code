interface LayoutProps {
  children: React.ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  return (
    <div>
      <header>
        <h1>My Application</h1>
      </header>
      <main>{children}</main>
      <footer>
        <p>&copy; 2023 My Application</p>
      </footer>
    </div>
  );
};
