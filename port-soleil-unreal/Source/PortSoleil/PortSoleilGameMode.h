#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "PortSoleilGameMode.generated.h"

class APortSoleilCharacter;
class APortSoleilVehicle;
class APortSoleilNPC;

UCLASS()
class PORTSOLEIL_API APortSoleilGameMode : public AGameModeBase
{
	GENERATED_BODY()

public:
	APortSoleilGameMode();
	virtual void BeginPlay() override;
	void Interact(APortSoleilCharacter* Character);
	void ExitVehicle(APortSoleilVehicle* Vehicle);
	void OnDroneDestroyed();
	void OnNPCDestroyed();
	int32 GetKills() const { return Kills; }
	int32 GetMoney() const { return Money; }

private:
	UPROPERTY()
	class UStaticMesh* CubeMesh = nullptr;

	int32 Kills = 0;
	int32 Money = 250;

	void BuildWorld();
	AActor* SpawnBox(FVector Location, FVector Size, bool bCollision = true);
	APortSoleilCharacter* SpawnPlayer();
	APortSoleilVehicle* SpawnVehicle(FVector Location, bool bAI, bool bPolice = false);
	APortSoleilNPC* SpawnNPC(FVector Location, bool bPolice = false);
	void SpawnEntities();
};
