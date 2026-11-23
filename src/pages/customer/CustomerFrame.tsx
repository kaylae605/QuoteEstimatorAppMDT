import type { ReactNode } from 'react';

/** Customer pages have no contractor navigation. The private link is the whole app. */
export function CustomerFrame({ children }: { children: ReactNode }) {
  return (
    <div className="app app--customer">
      <main>{children}</main>
    </div>
  );
}

const LAST_CODE_KEY = 'customer-last-code';

export function rememberCustomerCode(code: string) {
  sessionStorage.setItem(LAST_CODE_KEY, code);
}

export function lastCustomerCode() {
  return sessionStorage.getItem(LAST_CODE_KEY);
}
