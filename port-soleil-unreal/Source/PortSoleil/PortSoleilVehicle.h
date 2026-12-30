#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Pawn.h"
#include "PortSoleilVehicle.generated.h"

class APortSoleilCharacter;
class APortSoleilNPC;

UCLASS()
class PORTSOLEIL_API APortSoleilVehicle : public APawn
{
	GENERATED_BODY()

public:
	APortSoleilVehicle();
	virtual void Tick(float DeltaSeconds) override;
	virtual void SetupPlayerInputComponent(class UInputComponent* PlayerInputComponent) override;
	void DriveForward(float Value);
	void DriveRight(float Value);
	void ExitVehicle();

	UPROPERTY()
	APortSoleilCharacter* PlayerDriver = nullptr;

	UPROPERTY()
	APortSoleilNPC* AIDriver = nullptr;

private:
	UPROPERTY(VisibleAnywhere, Category = "Vehicle")
	class USceneComponent* VehicleRoot;

	UPROPERTY(VisibleAnywhere, Category = "Vehicle")
	class UStaticMeshComponent* BodyMesh;

	UPROPERTY(VisibleAnywhere, Category = "Vehicle")
	class UBoxComponent* VehicleCollision;

	float Speed = 0.0f;
	float Steering = 0.0f;
	float Throttle = 0.0f;
	float MaxSpeed = 2500.0f;
	float Acceleration = 800.0f;
};
