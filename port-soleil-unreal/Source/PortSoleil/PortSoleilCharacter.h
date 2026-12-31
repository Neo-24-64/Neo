#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "PortSoleilCharacter.generated.h"

UCLASS()
class PORTSOLEIL_API APortSoleilCharacter : public ACharacter
{
	GENERATED_BODY()

public:
	APortSoleilCharacter();
	virtual void Tick(float DeltaSeconds) override;
	virtual void SetupPlayerInputComponent(class UInputComponent* PlayerInputComponent) override;
	void MoveForward(float Value);
	void MoveRight(float Value);
	void Turn(float Value);
	void LookUp(float Value);
	void Fire();
	void Interact();
	void Reload();
	void ToggleFlashlight();
	void ReceiveDamage(float Amount);
	float GetHealth() const { return Health; }
	int32 GetAmmo() const { return Ammo; }

private:
	UPROPERTY(VisibleAnywhere, Category = "Camera")
	class UCameraComponent* FirstPersonCamera;

	UPROPERTY(VisibleAnywhere, Category = "Weapon")
	class USceneComponent* WeaponRoot;

	UPROPERTY(VisibleAnywhere, Category = "Weapon")
	class UStaticMeshComponent* GunMesh;

	UPROPERTY(VisibleAnywhere, Category = "Weapon")
	class USpotLightComponent* Flashlight;

	float FireCooldown = 0.0f;
	float Health = 100.0f;
	int32 Ammo = 24;
	bool bFlashlightOn = false;
};
