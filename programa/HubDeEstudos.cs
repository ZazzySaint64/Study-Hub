// Abre o Hub de Estudos sem mostrar terminal: liga o servidor escondido, e ele abre a janela.
using System;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

[assembly: AssemblyTitle("Hub de Estudos")]
[assembly: AssemblyProduct("Hub de Estudos")]
[assembly: AssemblyVersion("0.2.0.0")]

static class HubDeEstudos
{
    [STAThread]
    static int Main()
    {
        string pasta = AppDomain.CurrentDomain.BaseDirectory;
        string servidor = Path.Combine(pasta, "servidor.js");
        if (!File.Exists(servidor))
            return Avisar("Não encontrei os arquivos do hub.\n\nMantenha este programa dentro da pasta do projeto. Para abrir de outro lugar, crie um atalho.");

        var inicio = new ProcessStartInfo("node", "\"" + servidor + "\"")
        {
            WorkingDirectory = pasta,
            UseShellExecute = false,
            CreateNoWindow = true
        };
        try
        {
            using (Process processo = Process.Start(inicio))
            {
                if (processo.WaitForExit(4000) && processo.ExitCode != 0)
                    return Avisar("O hub não conseguiu iniciar.\n\nOs detalhes estão em dados\\erros.log. Confira também se o Node.js está na versão 24 ou mais nova.");
            }
            return 0;
        }
        catch (Win32Exception)
        {
            return Avisar("O hub precisa do Node.js para funcionar.\n\nInstale em https://nodejs.org e abra o programa de novo.");
        }
    }

    static int Avisar(string texto)
    {
        MessageBox.Show(texto, "Hub de Estudos", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        return 1;
    }
}
