using UnrealBuildTool;

public class PortSoleilTarget : TargetRules
{
	public PortSoleilTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Game;
		DefaultBuildSettings = BuildSettingsVersion.V2;
		IncludeOrderVersion = IncludeOrderVersionVersion.Latest;
		ExtraModuleNames.Add("PortSoleil");
	}
}
