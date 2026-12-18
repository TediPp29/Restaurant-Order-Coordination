
function visitKey(userId) {
  return `restora-tablet-visit-v1:${userId}`;
}

function validIds(ids) {
  return Array.isArray(ids)
    ? [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))]
    : [];
}

export function loadVisitOrderIds(userId) {
  try {
    return validIds(JSON.parse(sessionStorage.getItem(visitKey(userId))));
  } catch {
    return [];
  }
}

export function saveVisitOrderIds(userId, ids) {
  try {
    if (ids.length > 0) sessionStorage.setItem(visitKey(userId), JSON.stringify(validIds(ids)));
    else sessionStorage.removeItem(visitKey(userId));
    return true;
  } catch {
    return false;
  }
}
