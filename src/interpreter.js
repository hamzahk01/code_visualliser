/**
 * Custom Mini-Language Parser & Interpreter
 *
 * This parser uses a very simple line-by-line interpretation strategy.
 * It's designed to be beginner-friendly so anyone can read this code
 * and understand exactly how "code execution" is simulated!
 *
 * Supported Syntax:
 * - let x = 10
 * - x = x + 1
 * - function main()
 * - end function
 * - call main()
 */

export function parseAndExecute(code) {
  const lines = code.split('\n').map(l => l.trim());
  const steps = [];
  const globalScope = {};
  const functions = {};
  const callStack = [{ scope: 'global', vars: globalScope }];

  // First pass: Find functions
  let inFunction = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('function ')) {
      // e.g. "function add(a, b)"
      const match = line.match(/function\s+(\w+)\((.*)\)/);
      if (match) {
        const name = match[1];
        const args = match[2].split(',').map(a => a.trim()).filter(Boolean);
        inFunction = name;
        functions[name] = { name, args, startLine: i + 1, endLine: -1 };
      }
    } else if (line === 'end function' && inFunction) {
      functions[inFunction].endLine = i;
      inFunction = null;
    }
  }

  // Second pass: Execution Simulator
  let currentLine = 0;
  let maxSteps = 1000; // prevent infinite loops in our mini language
  let stepCount = 0;

  function currentContext() {
    return callStack[callStack.length - 1];
  }

  function getValue(token) {
    if (!token) return 0;
    if (!isNaN(token)) return Number(token);
    // Lookup in current scope then global
    const ctx = currentContext();
    if (ctx.vars[token] !== undefined) return ctx.vars[token];
    if (globalScope[token] !== undefined) return globalScope[token];
    return 0;
  }

  function recordStep(action, target = null, extra = {}) {
    steps.push({
      lineNumber: currentLine + 1, // 1-indexed
      scope: currentContext().scope,
      vars: { ...currentContext().vars },
      action,
      target,
      ...extra
    });
  }

  // Jump to start of main script (skip function definitions)
  while (currentLine < lines.length) {
    if (stepCount++ > maxSteps) break;

    const line = lines[currentLine];
    if (!line || line.startsWith('//') || line.startsWith('function ') || line === 'end function') {
      currentLine++;
      continue;
    }

    // Command: let x = 10
    if (line.startsWith('let ')) {
      const match = line.match(/let\s+(\w+)\s*=\s*(.*)/);
      if (match) {
        const varName = match[1];
        const valExpr = match[2];
        const val = getValue(valExpr);
        currentContext().vars[varName] = val;
        recordStep('DECLARE', varName, { value: val });
      }
      currentLine++;
      continue;
    }

    // Command: call myFunc(10)
    if (line.startsWith('call ')) {
      const match = line.match(/call\s+(\w+)\((.*)\)/);
      if (match) {
        const funcName = match[1];
        const args = match[2].split(',').map(a => a.trim()).filter(Boolean);
        
        if (functions[funcName]) {
          const fn = functions[funcName];
          const newScope = {};
          fn.args.forEach((argName, idx) => {
            newScope[argName] = getValue(args[idx]);
          });
          
          recordStep('CALL', funcName);
          callStack.push({ scope: funcName, vars: newScope, returnLine: currentLine + 1 });
          currentLine = fn.startLine;
          continue;
        }
      }
      currentLine++;
      continue;
    }

    // Command: return
    if (line.startsWith('return')) {
      const ctx = callStack.pop();
      recordStep('RETURN', ctx.scope);
      currentLine = ctx.returnLine;
      continue;
    }

    // Assignment / Math: x = y + 5
    const assignMatch = line.match(/(\w+)\s*=\s*(.*)/);
    if (assignMatch) {
      const varName = assignMatch[1];
      const expr = assignMatch[2];
      
      // Basic math parsing
      let val = 0;
      if (expr.includes('+')) {
        const parts = expr.split('+');
        val = getValue(parts[0].trim()) + getValue(parts[1].trim());
      } else if (expr.includes('-')) {
        const parts = expr.split('-');
        val = getValue(parts[0].trim()) - getValue(parts[1].trim());
      } else if (expr.includes('*')) {
        const parts = expr.split('*');
        val = getValue(parts[0].trim()) * getValue(parts[1].trim());
      } else {
        val = getValue(expr);
      }

      currentContext().vars[varName] = val;
      recordStep('ASSIGN', varName, { value: val });
      currentLine++;
      continue;
    }

    // If unhandled, check for while loop
    if (line.startsWith('while ')) {
      const match = line.match(/while\s+(.*)/);
      if (match) {
        const cond = match[1];
        let truthy = false;
        
        if (cond.includes('<')) {
          const parts = cond.split('<');
          truthy = getValue(parts[0].trim()) < getValue(parts[1].trim());
        } else if (cond.includes('>')) {
          const parts = cond.split('>');
          truthy = getValue(parts[0].trim()) > getValue(parts[1].trim());
        } else {
          truthy = getValue(cond) !== 0;
        }

        if (!truthy) {
          // skip to end while
          let nested = 1;
          while (currentLine < lines.length && nested > 0) {
            currentLine++;
            const l = lines[currentLine];
            if (l && l.startsWith('while ')) nested++;
            if (l && l === 'end while') nested--;
          }
        } else {
          // record loop start so we can jump back
          callStack[callStack.length - 1].loopStart = currentLine;
          recordStep('LOOP_START');
        }
      }
      currentLine++;
      continue;
    }

    if (line === 'end while') {
      currentLine = callStack[callStack.length - 1].loopStart;
      recordStep('LOOP_END');
      continue;
    }

    recordStep('NOOP');
    currentLine++;
  }

  // Record final state
  if (steps.length > 0) {
    steps.push({
      lineNumber: null,
      scope: currentContext().scope,
      vars: { ...currentContext().vars },
      action: 'DONE'
    });
  }

  return steps;
}
