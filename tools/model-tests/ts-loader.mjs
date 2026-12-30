export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    const relative = specifier.startsWith('./') || specifier.startsWith('../');
    const hasExt = specifier.endsWith('.ts') || specifier.endsWith('.js') || specifier.endsWith('.mjs') || specifier.endsWith('.json');
    if (relative && !hasExt) {
      return nextResolve(`${specifier}.ts`, context);
    }
    throw error;
  }
}
