import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ErrorNotice, PageHeader, Pagination } from '@wfh/shared';
import { useDebounced, useEmployees } from '../queries';

export function EmployeesPage() {
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';
  const page = Number(params.get('page') ?? 1) || 1;

  // The input updates at once; the URL (and so the request) follows after a pause in typing.
  const [input, setInput] = useState(search);
  const debounced = useDebounced(input.trim());
  useEffect(() => {
    if (debounced !== search) setParams(debounced ? { q: debounced } : {}, { replace: true });
  }, [debounced, search, setParams]);

  const employees = useEmployees({ search: search || undefined, page });
  const items = employees.data?.items ?? [];

  return (
    <>
      <PageHeader
        title="Employees"
        description="Employee master data and sign-in accounts."
        actions={<Link to="/employees/new" className="btn btn-primary">Add employee</Link>}
      />

      <div className="filters">
        <div className="field search-field">
          <label htmlFor="employee-search">Search</label>
          <input
            id="employee-search"
            type="search"
            placeholder="Name, NIP or email"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </div>
      </div>

      {employees.isError && <ErrorNotice error={employees.error} />}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>NIP</th>
              <th>Name</th>
              <th>Position</th>
              <th>Department</th>
              <th>Status</th>
              <th><span className="visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.id} className={e.isActive ? '' : 'row-inactive'}>
                <td className="mono">{e.nip}</td>
                <td>
                  <div className="cell-title">{e.fullname}</div>
                  <div className="muted small">{e.email}</div>
                </td>
                <td>{e.position}</td>
                <td>{e.department}</td>
                <td>
                  <span className={`tag ${e.isActive ? '' : 'tag-muted'}`}>{e.isActive ? 'Active' : 'Inactive'}</span>
                </td>
                <td className="cell-actions">
                  <Link to={`/employees/${e.id}`}>Edit</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {employees.isPending && <p className="empty">Loading</p>}
        {employees.isSuccess && items.length === 0 && (
          <p className="empty">{search ? `No employees match "${search}".` : 'No employees yet.'}</p>
        )}
      </div>

      {employees.data && employees.data.total > 0 && (
        <Pagination
          page={employees.data.page}
          limit={employees.data.limit}
          total={employees.data.total}
          onChange={(p) => setParams({ ...(search ? { q: search } : {}), ...(p > 1 ? { page: String(p) } : {}) })}
        />
      )}
    </>
  );
}
