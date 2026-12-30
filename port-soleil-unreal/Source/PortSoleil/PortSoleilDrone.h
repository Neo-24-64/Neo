#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "PortSoleilDrone.generated.h"

UCLASS()
class PORTSOLEIL_API APortSoleilDrone : public AActor
{
	GENERATED_BODY()

public:
	APortSoleilDrone();
	virtual void BeginPlay() override;
	virtual void Tick(float DeltaSeconds) override;
	void TakeDamage(float Amount);

private:
	UPROPERTY(VisibleAnywhere, Category = "Drone")
	class UStaticMeshComponent* DroneMesh;

	UPROPERTY(VisibleAnywhere, Category = "Drone")
	class UBoxComponent* DroneCollision;

	FVector HomeLocation = FVector::ZeroVector;
	float Health = 60.0f;
	float Phase = 0.0f;
	float AttackCooldown = 2.0f;
};
