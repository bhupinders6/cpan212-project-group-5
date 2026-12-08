export async function clientFetch(url, options, router) {
  const response = await fetch(url, options);
  if (response.status === 401) {
    router.replace("/clients/login");
    throw new Error("Your session has ended. Please log in again.");
  }
  return response;
}
