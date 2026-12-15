Option Explicit

Dim fso, WshShell, strDir, strServer, pythonCmd
Set fso = CreateObject("Scripting.FileSystemObject")
Set WshShell = CreateObject("WScript.Shell")

strDir = fso.GetParentFolderName(WScript.ScriptFullName)
strServer = strDir & "\server.py"
WshShell.CurrentDirectory = strDir

If Not fso.FileExists(strServer) Then
    MsgBox "server.py was not found:" & vbCrLf & strServer, vbCritical, "Scribzen"
    WScript.Quit 1
End If

pythonCmd = ""

If fso.FileExists(strDir & "\.venv\Scripts\pythonw.exe") Then
    pythonCmd = """" & strDir & "\.venv\Scripts\pythonw.exe"""
ElseIf CommandExists(WshShell, "pyw") Then
    pythonCmd = "pyw -3"
ElseIf CommandExists(WshShell, "pythonw") Then
    pythonCmd = "pythonw"
ElseIf fso.FileExists(strDir & "\.venv\Scripts\python.exe") Then
    pythonCmd = """" & strDir & "\.venv\Scripts\python.exe"""
ElseIf CommandExists(WshShell, "py") Then
    pythonCmd = "py -3"
ElseIf CommandExists(WshShell, "python") Then
    pythonCmd = "python"
End If

If pythonCmd = "" Then
    MsgBox "Python 3.8+ was not found in PATH.", vbCritical, "Scribzen"
    WScript.Quit 1
End If

WshShell.Run pythonCmd & " """ & strServer & """", 0, False

Function CommandExists(shellObj, cmdName)
    On Error Resume Next
    Dim rc
    rc = shellObj.Run("cmd.exe /c where " & cmdName & " >nul 2>&1", 0, True)
    If Err.Number = 0 And rc = 0 Then
        CommandExists = True
    Else
        CommandExists = False
    End If
    On Error GoTo 0
End Function
