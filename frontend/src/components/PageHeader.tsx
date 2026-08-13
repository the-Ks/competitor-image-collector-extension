type PageHeaderProps = {
  title: string;
  description: string;
  badge?: string;
};

export function PageHeader({ title, description, badge = '演示数据' }: PageHeaderProps) {
  return (
    <div className="page-header">
      <div>
        <span className="section-kicker">{badge}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </div>
  );
}
