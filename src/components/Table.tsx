import type { ReactNode } from 'react';

export interface TableColumn<T> {
  header: string;
  accessor?: keyof T;
  render?: (item: T) => ReactNode;
}

interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  renderActions?: (item: T) => ReactNode;
  emptyMessage?: string;
  rowClassName?: (item: T) => string;
}

export default function Table<T extends { id: number | string }>({
  columns,
  data,
  renderActions,
  emptyMessage = 'Nenhum registro encontrado.',
  rowClassName,
}: TableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="text-center py-5">
        <div className="empty-state-icon mb-3">
          <i className="bi bi-inbox" />
        </div>
        <p className="text-muted mb-0">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0">
        <thead className="table-light">
          <tr>
            {columns.map((col, idx) => (
              <th key={idx}>{col.header}</th>
            ))}
            {renderActions && <th className="text-end">Ações</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr key={item.id} className={rowClassName ? rowClassName(item) : ''}>
              {columns.map((col, idx) => (
                <td key={idx}>
                  {col.render
                    ? col.render(item)
                    : col.accessor
                      ? String(item[col.accessor] ?? '')
                      : ''}
                </td>
              ))}
              {renderActions && <td className="text-end">{renderActions(item)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}