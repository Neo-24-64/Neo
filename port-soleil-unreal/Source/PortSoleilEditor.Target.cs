using UnrealBuildTool;

public class PortSoleilEditorTarget : TargetRules
{
	public PortSoleilEditorTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Editor;
		DefaultBuildSettings = BuildSettingsVersion.V5;
		IncludeOrderVersion = IncludeOrderVersionVersion.Latest;
		ExtraModuleNames.Add("PortSoleil");
	}
}
