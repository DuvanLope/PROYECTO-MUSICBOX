const isDev = process.env.NODE_ENV !== 'production';

const debug = (...args: any[]) => {
  if (isDev) console.debug(...args);
};

const info = (...args: any[]) => {
  console.info(...args);
};

const warn = (...args: any[]) => {
  console.warn(...args);
};

const error = (...args: any[]) => {
  console.error(...args);
};

export default { debug, info, warn, error };
