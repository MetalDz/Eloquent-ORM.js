# Manual Review Before Apply Rule

Status: `ACTIVE`

## Rule
- Before creating, editing, deleting, or refactoring any file, show the planned patch/diff first.
- Do not apply the change until the user reviews it and explicitly approves it.

## Expected Workflow
1. Inspect the current code and explain the intended change.
2. Show the proposed patch/diff.
3. Wait for user approval.
4. Apply the approved change.
5. Run the required validation commands.
6. Provide the correct commit command for the validated slice.

## Scope
- New files
- Existing file edits
- Refactors
- Deletions
- Generated artifacts that change tracked files

## Reminder
- `Read-only first` means no file writes before approval.
- If the user wants direct auto-apply behavior, that must be stated explicitly.
